import "server-only";

import { randomUUID } from "node:crypto";

import { z } from "@/lib/zod";

import type { Prisma } from "@/generated/prisma/client";
import type { AppRole } from "@/lib/roles";
import { isValidRecordId } from "@/lib/validation/id";
import {
  type BankAccountFormInput,
  type BankAccountItem,
  bankAccountItemSchema,
  maskAccountNumber,
} from "@/lib/validation/payment";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db";

// Pengaturan rekening tujuan transfer manual di tabel Setting (key: "payment.bankAccounts").
// Tidak ada nomor rekening bawaan/karangan; kosong sampai diisi ADMIN / SUPER_ADMIN.

export const BANK_SETTING_KEY = "payment.bankAccounts";
export const BANK_MANAGERS: readonly AppRole[] = ["ADMIN", "SUPER_ADMIN"];
export const BANK_VIEWERS: readonly AppRole[] = ["ADMIN", "DIRECTOR", "SUPER_ADMIN"];

const bankAccountListSchema = z.array(bankAccountItemSchema);

export class BankAccountError extends Error {
  readonly code: "FORBIDDEN" | "NOT_FOUND";

  constructor(code: "FORBIDDEN" | "NOT_FOUND", message: string) {
    super(message);
    this.code = code;
  }
}

function parseBankAccounts(raw: unknown): BankAccountItem[] {
  const parsed = bankAccountListSchema.safeParse(raw);
  return parsed.success ? parsed.data : [];
}

/** Membaca rekening aktif (untuk halaman tagihan klien & email invoice terbit). */
export async function listActiveBankAccounts(): Promise<BankAccountItem[]> {
  const row = await db.setting.findUnique({
    where: { key: BANK_SETTING_KEY },
    select: { value: true },
  });
  return parseBankAccounts(row?.value).filter((item) => item.isActive);
}

/** Membaca seluruh rekening untuk admin & direksi (termasuk yang nonaktif). */
export async function listAdminBankAccounts(): Promise<BankAccountItem[]> {
  await requireRole(BANK_VIEWERS, "/admin/pembayaran");
  const row = await db.setting.findUnique({
    where: { key: BANK_SETTING_KEY },
    select: { value: true },
  });
  return parseBankAccounts(row?.value);
}

async function lockAndReadAccounts(tx: Prisma.TransactionClient): Promise<BankAccountItem[]> {
  await tx.$queryRaw`
    INSERT INTO "Setting" ("key", "value", "updatedAt")
    VALUES (${BANK_SETTING_KEY}, '[]'::jsonb, NOW())
    ON CONFLICT ("key") DO NOTHING
  `;
  const rows = await tx.$queryRaw<{ value: unknown }[]>`
    SELECT "value" FROM "Setting" WHERE "key" = ${BANK_SETTING_KEY} FOR UPDATE
  `;
  return parseBankAccounts(rows[0]?.value);
}

async function writeAccounts(tx: Prisma.TransactionClient, items: BankAccountItem[]) {
  await tx.setting.update({
    where: { key: BANK_SETTING_KEY },
    data: { value: items as unknown as Prisma.InputJsonValue },
  });
}

export async function createBankAccount(
  input: BankAccountFormInput,
  ipAddress: string | null = null,
): Promise<BankAccountItem> {
  const actor = await requireRole(BANK_MANAGERS, "/admin/pembayaran");
  if (!BANK_MANAGERS.includes(actor.role)) {
    throw new BankAccountError("FORBIDDEN", "Anda tidak berhak mengatur rekening transfer.");
  }

  return db.$transaction(async (tx) => {
    const list = await lockAndReadAccounts(tx);
    const created: BankAccountItem = {
      id: `bank_${randomUUID().slice(0, 12)}`,
      bankName: input.bankName,
      accountNumber: input.accountNumber,
      accountHolder: input.accountHolder,
      branch: input.branch,
      isActive: input.isActive,
    };
    await writeAccounts(tx, [...list, created]);

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "payment.bank_create",
        entityType: "Setting",
        entityId: BANK_SETTING_KEY,
        ipAddress,
        metadata: {
          bankId: created.id,
          bankName: created.bankName,
          suffix: maskAccountNumber(created.accountNumber),
        },
      },
    });
    return created;
  });
}

export async function updateBankAccount(
  bankId: string,
  input: BankAccountFormInput,
  ipAddress: string | null = null,
): Promise<BankAccountItem> {
  const actor = await requireRole(BANK_MANAGERS, "/admin/pembayaran");
  if (!BANK_MANAGERS.includes(actor.role)) {
    throw new BankAccountError("FORBIDDEN", "Anda tidak berhak mengatur rekening transfer.");
  }
  if (!isValidRecordId(bankId)) {
    throw new BankAccountError("NOT_FOUND", "Rekening tidak ditemukan.");
  }

  return db.$transaction(async (tx) => {
    const list = await lockAndReadAccounts(tx);
    const index = list.findIndex((item) => item.id === bankId);
    if (index === -1) {
      throw new BankAccountError("NOT_FOUND", "Rekening tidak ditemukan.");
    }

    const updated: BankAccountItem = {
      id: bankId,
      bankName: input.bankName,
      accountNumber: input.accountNumber,
      accountHolder: input.accountHolder,
      branch: input.branch,
      isActive: input.isActive,
    };
    const nextList = [...list];
    nextList[index] = updated;
    await writeAccounts(tx, nextList);

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "payment.bank_update",
        entityType: "Setting",
        entityId: BANK_SETTING_KEY,
        ipAddress,
        metadata: {
          bankId: updated.id,
          bankName: updated.bankName,
          suffix: maskAccountNumber(updated.accountNumber),
          isActive: updated.isActive,
        },
      },
    });
    return updated;
  });
}

export async function deleteBankAccount(
  bankId: string,
  ipAddress: string | null = null,
): Promise<void> {
  const actor = await requireRole(BANK_MANAGERS, "/admin/pembayaran");
  if (!BANK_MANAGERS.includes(actor.role)) {
    throw new BankAccountError("FORBIDDEN", "Anda tidak berhak mengatur rekening transfer.");
  }
  if (!isValidRecordId(bankId)) {
    throw new BankAccountError("NOT_FOUND", "Rekening tidak ditemukan.");
  }

  await db.$transaction(async (tx) => {
    const list = await lockAndReadAccounts(tx);
    const existing = list.find((item) => item.id === bankId);
    if (!existing) {
      throw new BankAccountError("NOT_FOUND", "Rekening tidak ditemukan.");
    }
    await writeAccounts(
      tx,
      list.filter((item) => item.id !== bankId),
    );

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "payment.bank_delete",
        entityType: "Setting",
        entityId: BANK_SETTING_KEY,
        ipAddress,
        metadata: {
          bankId: existing.id,
          bankName: existing.bankName,
        },
      },
    });
  });
}
