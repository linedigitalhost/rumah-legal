import "server-only";

import { randomBytes } from "node:crypto";

import {
  buildGatewayOrderId,
  classifyDuitkuResult,
  createDuitkuRequestSignature,
  createDuitkuStatusSignature,
  duitkuCallbackSchema,
  isDuitkuPaymentUrl,
  parseGatewayAmount,
  parseInvoiceNumberFromGatewayOrderId,
  verifyDuitkuCallbackSignature,
} from "@/lib/duitku";
import { isOrderBillable, UNBILLABLE_ORDER_MESSAGE } from "@/lib/invoice";
import { isValidRecordId } from "@/lib/validation/id";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db";
import { rateLimit } from "@/server/rate-limit";
import { notifyAdminUnexpectedPayment, notifyInvoiceEvent } from "@/server/services/invoice-notify";
import { INVOICE_MANAGERS, InvoiceServiceError } from "@/server/services/invoice.service";
import { getDuitkuConfig } from "@/server/services/duitku-config";
import { requireOrderActor } from "@/server/services/order.service";

// Masa berlaku tagihan di Duitku (menit).
const EXPIRY_MINUTES = 24 * 60;

export async function initiateDuitkuPayment(invoiceId: string, ipAddress: string | null = null) {
  const actor = await requireOrderActor();
  if (actor.role !== "CLIENT") {
    throw new InvoiceServiceError(
      "FORBIDDEN",
      "Pembayaran online hanya dapat dimulai dari akun klien.",
    );
  }
  if (!isValidRecordId(invoiceId)) {
    throw new InvoiceServiceError("NOT_FOUND", "Invoice tidak ditemukan.");
  }

  if (!rateLimit(`payment-init:${actor.id}`, 10, 15 * 60_000)) {
    throw new InvoiceServiceError(
      "CONFLICT",
      "Terlalu banyak percobaan. Silakan coba lagi dalam 15 menit.",
    );
  }

  const cfg = getDuitkuConfig();
  if (!cfg.enabled) {
    throw new InvoiceServiceError(
      "CONFLICT",
      "Pembayaran online belum tersedia saat ini. Silakan gunakan transfer bank manual.",
    );
  }

  const invoice = await db.invoice.findFirst({
    where: {
      id: invoiceId,
      order: { clientId: actor.id },
    },
    select: {
      id: true,
      number: true,
      amount: true,
      description: true,
      status: true,
      order: {
        select: {
          status: true,
          code: true,
          packageNameSnapshot: true,
          client: { select: { name: true, email: true } },
        },
      },
    },
  });

  if (!invoice) {
    throw new InvoiceServiceError("NOT_FOUND", "Invoice tidak ditemukan.");
  }
  if (invoice.status !== "ISSUED") {
    throw new InvoiceServiceError(
      "CONFLICT",
      "Hanya invoice berstatus Terbit yang dapat dibayar secara online.",
    );
  }
  if (!isOrderBillable(invoice.order.status)) {
    throw new InvoiceServiceError("CONFLICT", UNBILLABLE_ORDER_MESSAGE);
  }
  if (invoice.amount <= 0) {
    throw new InvoiceServiceError("INVALID_INPUT", "Nominal invoice tidak valid.");
  }

  const attemptOrderId = buildGatewayOrderId(invoice.number, randomBytes(4).toString("hex"));
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
  const customerName = invoice.order.client.name.slice(0, 50);
  const body = JSON.stringify({
    paymentAmount: invoice.amount,
    merchantOrderId: attemptOrderId,
    productDetails: `${invoice.number} - ${invoice.order.packageNameSnapshot}`.slice(0, 255),
    email: invoice.order.client.email,
    customerVaName: customerName.slice(0, 20),
    itemDetails: [
      {
        name: invoice.order.packageNameSnapshot.slice(0, 50),
        price: invoice.amount,
        quantity: 1,
      },
    ],
    customerDetail: { firstName: customerName, email: invoice.order.client.email },
    callbackUrl: `${siteUrl}/api/webhooks/duitku`,
    returnUrl: `${siteUrl}/akun/order/${encodeURIComponent(invoice.order.code)}`,
    expiryPeriod: EXPIRY_MINUTES,
  });
  const timestamp = String(Date.now());

  let response: Response;
  try {
    response = await fetch(cfg.createInvoiceUrl, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "x-duitku-merchantcode": cfg.merchantCode,
        "x-duitku-timestamp": timestamp,
        "x-duitku-signature": createDuitkuRequestSignature({
          merchantCode: cfg.merchantCode,
          timestamp,
          body,
          apiKey: cfg.apiKey,
        }),
        "x-duitku-signature-version": "2",
      },
      body,
      signal: AbortSignal.timeout(15_000),
    });
  } catch (error) {
    console.error("[duitku] gagal menghubungi API:", error);
    throw new InvoiceServiceError(
      "CONFLICT",
      "Layanan pembayaran online sedang tidak dapat dihubungi. Silakan coba lagi atau gunakan transfer bank.",
    );
  }

  if (!response.ok) {
    console.error("[duitku] API merespons galat:", response.status);
    throw new InvoiceServiceError(
      "CONFLICT",
      "Permintaan sesi pembayaran online ditolak oleh penyedia. Silakan coba lagi atau hubungi admin.",
    );
  }

  const json = (await response.json().catch(() => null)) as {
    statusCode?: unknown;
    paymentUrl?: unknown;
  } | null;

  // Browser diarahkan ke alamat ini: hanya terima halaman milik Duitku.
  const paymentUrl = json?.paymentUrl;
  if (json?.statusCode !== "00" || !isDuitkuPaymentUrl(paymentUrl)) {
    throw new InvoiceServiceError("CONFLICT", "Respons sesi pembayaran online tidak valid.");
  }

  await db.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string; status: string }[]>`
      SELECT "id", "status" FROM "Invoice" WHERE "id" = ${invoice.id} FOR UPDATE
    `;
    const row = locked[0];
    if (!row || row.status !== "ISSUED") {
      throw new InvoiceServiceError(
        "CONFLICT",
        "Status invoice berubah sebelum sesi pembayaran disimpan.",
      );
    }

    await tx.invoice.update({
      where: { id: invoice.id },
      data: { gatewayRef: attemptOrderId },
    });

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "invoice.gateway_init",
        entityType: "Invoice",
        entityId: invoice.id,
        ipAddress,
        metadata: {
          number: invoice.number,
          orderId: attemptOrderId,
          amount: invoice.amount,
        },
      },
    });
  });

  return {
    redirectUrl: paymentUrl,
    orderId: attemptOrderId,
    orderCode: invoice.order.code,
  };
}

export type WebhookProcessResult = {
  status: number;
  body: Record<string, unknown>;
};

/**
 * Memproses callback Duitku: tanda tangan HMAC versi 2, pencocokan percobaan bayar dan nominal
 * di bawah kunci baris `Invoice`, idempoten. Redirect dari browser tidak pernah dipercaya.
 */
export async function processDuitkuCallback(
  rawBody: unknown,
  ipAddress: string | null = null,
): Promise<WebhookProcessResult> {
  const cfg = getDuitkuConfig();
  if (!cfg.enabled) {
    return { status: 503, body: { ok: false, error: "Payment gateway belum dikonfigurasi." } };
  }

  const parsed = duitkuCallbackSchema.safeParse(rawBody);
  if (!parsed.success) {
    return { status: 400, body: { ok: false, error: "Payload notifikasi tidak valid." } };
  }

  const data = parsed.data;
  if (data.merchantCode !== cfg.merchantCode || !verifyDuitkuCallbackSignature(data, cfg.apiKey)) {
    return { status: 403, body: { ok: false, error: "Tanda tangan callback tidak valid." } };
  }

  return applyDuitkuResult(data, ipAddress);
}

export async function reconcileDuitkuPayment(invoiceId: string, ipAddress: string | null) {
  const actor = await requireRole(INVOICE_MANAGERS, "/admin/order");
  if (!isValidRecordId(invoiceId)) {
    throw new InvoiceServiceError("NOT_FOUND", "Invoice tidak ditemukan.");
  }
  if (!rateLimit(`payment-status:${actor.id}`, 10, 60_000)) {
    throw new InvoiceServiceError(
      "CONFLICT",
      "Terlalu banyak pengecekan. Coba lagi dalam satu menit.",
    );
  }

  const invoice = await db.invoice.findUnique({
    where: { id: invoiceId },
    select: { gatewayRef: true, number: true, orderId: true, order: { select: { code: true } } },
  });
  const orderId = invoice?.gatewayRef;
  if (!invoice || !orderId || parseInvoiceNumberFromGatewayOrderId(orderId) !== invoice.number) {
    throw new InvoiceServiceError("NOT_FOUND", "Referensi pembayaran Duitku tidak ditemukan.");
  }

  const cfg = getDuitkuConfig();
  if (!cfg.enabled) {
    throw new InvoiceServiceError("CONFLICT", "Duitku belum dikonfigurasi.");
  }

  const response = await fetch(cfg.transactionStatusUrl, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      merchantCode: cfg.merchantCode,
      merchantOrderId: orderId,
      signature: createDuitkuStatusSignature(cfg.merchantCode, orderId, cfg.apiKey),
    }),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15_000),
  }).catch(() => null);
  const result = response?.ok ? await response.json().catch(() => null) : null;
  if (result?.merchantOrderId !== orderId || typeof result.statusCode !== "string") {
    throw new InvoiceServiceError("CONFLICT", "Status belum dapat diverifikasi dari Duitku.");
  }

  const order = { orderId: invoice.orderId, orderCode: invoice.order.code };
  if (result.statusCode === "01") {
    return { ...order, message: "Pembayaran masih menunggu di Duitku." };
  }
  if (result.statusCode === "02") {
    return { ...order, message: "Percobaan pembayaran dibatalkan di Duitku." };
  }
  if (
    result.statusCode !== "00" ||
    (typeof result.amount !== "string" && typeof result.amount !== "number") ||
    typeof result.reference !== "string" ||
    result.reference.length < 1 ||
    result.reference.length > 100
  ) {
    throw new InvoiceServiceError("CONFLICT", "Hasil pengecekan Duitku tidak dapat digunakan.");
  }

  const applied = await applyDuitkuResult(
    {
      merchantOrderId: orderId,
      amount: String(result.amount),
      resultCode: "00",
      reference: result.reference,
      paymentCode: "",
    },
    ipAddress,
    actor.id,
  );
  if (applied.status !== 200) {
    throw new InvoiceServiceError("CONFLICT", "Status Duitku tidak sesuai dengan invoice.");
  }
  return {
    ...order,
    message: applied.body.ignored
      ? "Pembayaran tambahan terdeteksi. Periksa catatan aktivitas dan tindak lanjuti pengembalian dana."
      : "Pembayaran terverifikasi lunas di Duitku.",
  };
}

async function applyDuitkuResult(
  data: {
    merchantOrderId: string;
    amount: string;
    resultCode: string;
    reference: string;
    paymentCode: string;
  },
  ipAddress: string | null,
  actorId: string | null = null,
): Promise<WebhookProcessResult> {
  const orderId = data.merchantOrderId;
  const expectedInvoiceNumber = parseInvoiceNumberFromGatewayOrderId(orderId);
  if (!expectedInvoiceNumber) {
    return { status: 404, body: { ok: false, error: "Format referensi tagihan tidak dikenal." } };
  }

  const parsedAmount = parseGatewayAmount(data.amount);
  if (parsedAmount === null) {
    return { status: 422, body: { ok: false, error: "Format nominal transaksi tidak valid." } };
  }

  const outcome = classifyDuitkuResult(data.resultCode);

  const txResult = await db.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string; gatewayRef: string | null }[]>`
      SELECT "id", "gatewayRef"
      FROM "Invoice"
      WHERE "number" = ${expectedInvoiceNumber}
      FOR UPDATE
    `;
    const target = locked[0];
    // Klien bisa membayar percobaan lama (mis. VA pertama), bukan hanya yang terakhir.
    const knownAttempt =
      !!target &&
      (target.gatewayRef === orderId ||
        (await tx.activityLog.count({
          where: {
            action: "invoice.gateway_init",
            entityId: target.id,
            metadata: { path: ["orderId"], equals: orderId },
          },
        })) > 0);
    if (!target || !knownAttempt) {
      return {
        status: 404,
        body: { ok: false, error: "Invoice dengan referensi transaksi ini tidak ditemukan." },
        notifyInvoiceId: null as string | null,
      };
    }

    const invoice = await tx.invoice.findUnique({
      where: { id: target.id },
      select: {
        id: true,
        number: true,
        amount: true,
        status: true,
        method: true,
        gatewayRef: true,
        orderId: true,
        order: { select: { code: true } },
      },
    });
    if (!invoice) {
      return {
        status: 404,
        body: { ok: false, error: "Invoice tidak ditemukan." },
        notifyInvoiceId: null as string | null,
      };
    }

    if (parsedAmount !== invoice.amount) {
      await tx.activityLog.create({
        data: {
          actorId,
          action: actorId ? "invoice.gateway_status_rejected" : "invoice.gateway_webhook_rejected",
          entityType: "Invoice",
          entityId: invoice.id,
          ipAddress,
          metadata: {
            number: invoice.number,
            expectedAmount: invoice.amount,
            receivedAmount: parsedAmount,
            orderId: orderId,
          },
        },
      });
      return {
        status: 422,
        body: { ok: false, error: "Nominal pembayaran tidak sesuai dengan tagihan." },
        notifyInvoiceId: null as string | null,
      };
    }

    if (outcome === "PAID") {
      const samePayment = invoice.method === "PAYMENT_GATEWAY" && invoice.gatewayRef === orderId;
      if (invoice.status === "PAID" && samePayment) {
        return {
          status: 200,
          body: { ok: true, idempotent: true },
          notifyInvoiceId: null as string | null,
        };
      }
      // Uang diterima untuk invoice yang sudah lunas/dibatalkan: admin harus tahu (refund).
      if (invoice.status !== "ISSUED") {
        const reported = await tx.activityLog.count({
          where: {
            action: "invoice.gateway_unexpected_payment",
            entityId: invoice.id,
            metadata: { path: ["orderId"], equals: orderId },
          },
        });
        if (reported === 0) {
          await tx.activityLog.create({
            data: {
              actorId,
              action: "invoice.gateway_unexpected_payment",
              entityType: "Invoice",
              entityId: invoice.id,
              ipAddress,
              metadata: {
                number: invoice.number,
                invoiceStatus: invoice.status,
                orderId: orderId,
              },
            },
          });
        }
        return {
          status: 200,
          body: { ok: true, ignored: true },
          notifyInvoiceId: null as string | null,
          unexpected:
            reported === 0
              ? {
                  orderCode: invoice.order.code,
                  invoiceNumber: invoice.number,
                  amount: invoice.amount,
                }
              : undefined,
        };
      }

      await tx.invoice.update({
        where: { id: invoice.id },
        data: {
          status: "PAID",
          method: "PAYMENT_GATEWAY",
          gatewayRef: orderId,
          paidAt: new Date(),
          proofRejectionNote: null,
        },
      });

      await tx.activityLog.create({
        data: {
          actorId,
          action: "invoice.gateway_paid",
          entityType: "Invoice",
          entityId: invoice.id,
          ipAddress,
          metadata: {
            number: invoice.number,
            from: "ISSUED",
            to: "PAID",
            method: "PAYMENT_GATEWAY",
            orderId: orderId,
            reference: data.reference,
            paymentCode: data.paymentCode,
          },
        },
      });

      return {
        status: 200,
        body: { ok: true },
        notifyInvoiceId: invoice.id,
      };
    }

    if (outcome === "FAILED") {
      await tx.activityLog.create({
        data: {
          actorId: null,
          action: "invoice.gateway_failed",
          entityType: "Invoice",
          entityId: invoice.id,
          ipAddress,
          metadata: {
            number: invoice.number,
            orderId: orderId,
            resultCode: data.resultCode,
            paymentCode: data.paymentCode,
          },
        },
      });
    }

    return {
      status: 200,
      body: { ok: true, outcome: outcome.toLowerCase() },
      notifyInvoiceId: null as string | null,
    };
  });

  if (txResult.notifyInvoiceId) {
    void notifyInvoiceEvent({ invoiceId: txResult.notifyInvoiceId, type: "PAID" });
  }

  if ("unexpected" in txResult && txResult.unexpected) {
    void notifyAdminUnexpectedPayment(txResult.unexpected);
  }

  return { status: txResult.status, body: txResult.body };
}
