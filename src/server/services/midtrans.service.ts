import "server-only";

import { randomBytes } from "node:crypto";

import {
  buildMidtransOrderId,
  classifyMidtransNotification,
  midtransWebhookSchema,
  parseInvoiceNumberFromMidtransOrderId,
  parseMidtransGrossAmount,
  verifyMidtransSignature,
} from "@/lib/midtrans";
import { isValidRecordId } from "@/lib/validation/id";
import { db } from "@/server/db";
import { notifyInvoiceEvent } from "@/server/services/invoice-notify";
import { InvoiceServiceError } from "@/server/services/invoice.service";
import { getMidtransServerConfig } from "@/server/services/midtrans-config";
import { requireOrderActor } from "@/server/services/order.service";

export async function initiateMidtransSnapPayment(
  invoiceId: string,
  ipAddress: string | null = null,
) {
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

  const cfg = getMidtransServerConfig();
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
  if (invoice.amount <= 0) {
    throw new InvoiceServiceError("INVALID_INPUT", "Nominal invoice tidak valid.");
  }

  const attemptOrderId = buildMidtransOrderId(invoice.number, randomBytes(4).toString("hex"));
  const authHeader = `Basic ${Buffer.from(`${cfg.serverKey}:`).toString("base64")}`;
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
  const finishUrl = `${siteUrl}/akun/order/${encodeURIComponent(invoice.order.code)}`;

  let snapResponse: Response;
  try {
    snapResponse = await fetch(cfg.snapApiUrl, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: authHeader,
      },
      body: JSON.stringify({
        transaction_details: {
          order_id: attemptOrderId,
          gross_amount: invoice.amount,
        },
        item_details: [
          {
            id: invoice.number,
            price: invoice.amount,
            quantity: 1,
            name: `${invoice.order.packageNameSnapshot}`.slice(0, 50),
          },
        ],
        customer_details: {
          first_name: invoice.order.client.name.slice(0, 50),
          email: invoice.order.client.email,
        },
        custom_field1: invoice.number,
        callbacks: {
          finish: finishUrl,
        },
      }),
      signal: AbortSignal.timeout(15_000),
    });
  } catch (error) {
    console.error("[midtrans] gagal menghubungi Snap API:", error);
    throw new InvoiceServiceError(
      "CONFLICT",
      "Layanan pembayaran online sedang tidak dapat dihubungi. Silakan coba lagi atau gunakan transfer bank.",
    );
  }

  if (!snapResponse.ok) {
    console.error("[midtrans] Snap API merespons galat:", snapResponse.status);
    throw new InvoiceServiceError(
      "CONFLICT",
      "Permintaan sesi pembayaran online ditolak oleh penyedia. Silakan coba lagi atau hubungi admin.",
    );
  }

  const json = (await snapResponse.json().catch(() => null)) as {
    token?: unknown;
    redirect_url?: unknown;
  } | null;

  if (!json || typeof json.token !== "string" || typeof json.redirect_url !== "string") {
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
    token: json.token,
    redirectUrl: json.redirect_url,
    orderId: attemptOrderId,
    orderCode: invoice.order.code,
  };
}

export type WebhookProcessResult = {
  status: number;
  body: Record<string, unknown>;
};

/**
 * Memproses webhook Midtrans secara terverifikasi dan idempoten:
 * 1. Memeriksa keberadaan `MIDTRANS_SERVER_KEY` (tolak 503 bila kosong).
 * 2. Validasi bentuk payload via Zod.
 * 3. Verifikasi tanda tangan SHA-512 secara constant-time (`timingSafeEqual`).
 * 4. Mengunci baris `Invoice` (`FOR UPDATE`) dan mencocokkan nomor invoice + `gatewayRef` + nominal persis.
 * 5. Idempoten terhadap notifikasi berulang; tidak mempercayai redirect dari browser.
 */
export async function processMidtransWebhook(
  rawBody: unknown,
  ipAddress: string | null = null,
): Promise<WebhookProcessResult> {
  const cfg = getMidtransServerConfig();
  if (!cfg.serverKey) {
    return { status: 503, body: { ok: false, error: "Payment gateway belum dikonfigurasi." } };
  }

  const parsed = midtransWebhookSchema.safeParse(rawBody);
  if (!parsed.success) {
    return { status: 400, body: { ok: false, error: "Payload notifikasi tidak valid." } };
  }

  const data = parsed.data;
  const grossAmountStr =
    typeof data.gross_amount === "number" ? String(data.gross_amount) : data.gross_amount;

  const sigValid = verifyMidtransSignature({
    orderId: data.order_id,
    statusCode: data.status_code,
    grossAmount: grossAmountStr,
    serverKey: cfg.serverKey,
    signatureKey: data.signature_key,
  });
  if (!sigValid) {
    return { status: 403, body: { ok: false, error: "Tanda tangan webhook tidak valid." } };
  }

  const expectedInvoiceNumber = parseInvoiceNumberFromMidtransOrderId(data.order_id);
  if (!expectedInvoiceNumber) {
    return { status: 404, body: { ok: false, error: "Format referensi tagihan tidak dikenal." } };
  }

  if (data.custom_field1 && data.custom_field1 !== expectedInvoiceNumber) {
    return {
      status: 422,
      body: { ok: false, error: "Nomor invoice tidak cocok dengan referensi." },
    };
  }

  const parsedAmount = parseMidtransGrossAmount(data.gross_amount);
  if (parsedAmount === null) {
    return { status: 422, body: { ok: false, error: "Format nominal transaksi tidak valid." } };
  }

  const outcome = classifyMidtransNotification(data.transaction_status, data.fraud_status);

  const txResult = await db.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id"
      FROM "Invoice"
      WHERE "number" = ${expectedInvoiceNumber}
        AND "gatewayRef" = ${data.order_id}
      FOR UPDATE
    `;
    const target = locked[0];
    if (!target) {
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
        orderId: true,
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
          actorId: null,
          action: "invoice.gateway_webhook_rejected",
          entityType: "Invoice",
          entityId: invoice.id,
          ipAddress,
          metadata: {
            number: invoice.number,
            expectedAmount: invoice.amount,
            receivedAmount: parsedAmount,
            orderId: data.order_id,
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
      if (invoice.status === "PAID") {
        return {
          status: 200,
          body: { ok: true, idempotent: true },
          notifyInvoiceId: null as string | null,
        };
      }
      if (invoice.status !== "ISSUED") {
        await tx.activityLog.create({
          data: {
            actorId: null,
            action: "invoice.gateway_webhook_ignored",
            entityType: "Invoice",
            entityId: invoice.id,
            ipAddress,
            metadata: {
              number: invoice.number,
              invoiceStatus: invoice.status,
              transactionStatus: data.transaction_status,
            },
          },
        });
        return {
          status: 200,
          body: { ok: true, ignored: true },
          notifyInvoiceId: null as string | null,
        };
      }

      await tx.invoice.update({
        where: { id: invoice.id },
        data: {
          status: "PAID",
          method: "PAYMENT_GATEWAY",
          paidAt: new Date(),
          proofRejectionNote: null,
        },
      });

      await tx.activityLog.create({
        data: {
          actorId: null,
          action: "invoice.gateway_paid",
          entityType: "Invoice",
          entityId: invoice.id,
          ipAddress,
          metadata: {
            number: invoice.number,
            from: "ISSUED",
            to: "PAID",
            method: "PAYMENT_GATEWAY",
            orderId: data.order_id,
            transactionId: data.transaction_id ?? null,
            paymentType: data.payment_type ?? null,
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
            orderId: data.order_id,
            transactionStatus: data.transaction_status,
            paymentType: data.payment_type ?? null,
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

  return { status: txResult.status, body: txResult.body };
}
