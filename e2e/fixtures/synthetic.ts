import { hashPassword, symmetricEncrypt } from "better-auth/crypto";
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import pg from "pg";
import sharp from "sharp";

import { assertSafeE2eEnvironment } from "./e2e-guard";

export const E2E_ACCOUNTS = {
  admin: {
    email: "admin-e2e@test.local",
    name: "Admin Sintetis E2E",
    password: "E2e!AdminPassword1",
    role: "ADMIN" as const,
    with2fa: true,
    backupCodes: [
      "111111-1111",
      "222222-2222",
      "333333-3333",
      "444444-4444",
      "555555-5555",
      "666666-6666",
    ],
  },
  director: {
    email: "director-e2e@test.local",
    name: "Direktur Sintetis E2E",
    password: "E2e!DirectorPass1",
    role: "DIRECTOR" as const,
    with2fa: true,
    backupCodes: ["111111-1111", "222222-2222"],
  },
  staff: {
    email: "staff-e2e@test.local",
    name: "Staf Sintetis E2E",
    password: "E2e!StaffPassword1",
    role: "STAFF" as const,
    with2fa: true,
    backupCodes: ["111111-1111", "222222-2222"],
  },
  client1: {
    email: "client1-e2e@test.local",
    name: "Klien Satu Sintetis",
    password: "E2e!ClientPass1",
    role: "CLIENT" as const,
    with2fa: false,
    backupCodes: [] as string[],
  },
  client2: {
    email: "client2-e2e@test.local",
    name: "Klien Dua Sintetis",
    password: "E2e!ClientPass2",
    role: "CLIENT" as const,
    with2fa: false,
    backupCodes: [] as string[],
  },
};

export const E2E_PACKAGE = {
  categorySlug: "e2e-kategori-uji",
  categoryName: "Kategori Layanan Uji E2E",
  packageSlug: "e2e-paket-uji",
  packageName: "Paket Pendirian Uji E2E",
  priceFrom: 2500000,
  requirementLabel: "Dokumen Identitas Uji E2E",
};

export async function createSyntheticPng(): Promise<Buffer> {
  return sharp({
    create: { width: 32, height: 32, channels: 3, background: { r: 24, g: 52, b: 92 } },
  })
    .png()
    .toBuffer();
}

export async function createSyntheticJpg(): Promise<Buffer> {
  return sharp({
    create: { width: 64, height: 64, channels: 3, background: { r: 242, g: 238, b: 230 } },
  })
    .jpeg({ quality: 85 })
    .toBuffer();
}

// PDF 1.4 minimal valid (header %PDF-1.4 + body + %%EOF).
export const SYNTHETIC_PDF = Buffer.from(
  "%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n",
  "utf8",
);

export const SYNTHETIC_HTML_INVALID = Buffer.from(
  "<html><body><script>alert('invalid')</script></body></html>",
  "utf8",
);

function createClient(databaseUrl: string) {
  return new pg.Client({ connectionString: databaseUrl });
}

export async function resetAndSeedSyntheticE2eData() {
  // Wajib validasi fail-closed SEBELUM membuka koneksi maupun melakukan retry/mutasi DB.
  const safe = assertSafeE2eEnvironment(process.env, {
    defaultBaseURL: `http://localhost:${process.env.E2E_PORT || "3101"}`,
  });

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await runResetAndSeed(safe.databaseUrl);
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (attempt < 3 && (msg.includes("ECONNRESET") || msg.includes("ECONNREFUSED"))) {
        await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
        continue;
      }
      throw error;
    }
  }
  throw new Error("Gagal menyiapkan data sintetis E2E.");
}

async function runResetAndSeed(databaseUrl: string) {
  const rawSecret = process.env.BETTER_AUTH_SECRET;
  if (!rawSecret || rawSecret.length < 16) {
    throw new Error("BETTER_AUTH_SECRET wajib diisi minimal 16 karakter untuk E2E.");
  }
  const secret: string = rawSecret;

  const client = createClient(databaseUrl);
  // Cegah event error asinkron saat proxy lokal prisma-dev menutup soket menjatuhkan worker Playwright.
  client.on("error", () => {});
  await client.connect();

  try {
    // Bersihkan sisa uji E2E agar pengulangan deterministik.
    await client.query(`DELETE FROM "Setting" WHERE "key" = 'payment.bankAccounts'`);
    const e2eUsers = await client.query<{ id: string }>(
      `SELECT "id" FROM "User" WHERE "email" LIKE '%-e2e@test.local'`,
    );
    const e2eUserIds = e2eUsers.rows.map((r) => r.id);

    if (e2eUserIds.length > 0) {
      await client.query(`DELETE FROM "Session" WHERE "userId" = ANY($1::text[])`, [e2eUserIds]);
      await client.query(`DELETE FROM "ActivityLog" WHERE "actorId" = ANY($1::text[])`, [
        e2eUserIds,
      ]);
      const e2eOrders = await client.query<{ id: string }>(
        `SELECT "id" FROM "Order" WHERE "clientId" = ANY($1::text[])`,
        [e2eUserIds],
      );
      const e2eOrderIds = e2eOrders.rows.map((r) => r.id);
      if (e2eOrderIds.length > 0) {
        await client.query(`DELETE FROM "Invoice" WHERE "orderId" = ANY($1::text[])`, [
          e2eOrderIds,
        ]);
        await client.query(`DELETE FROM "OrderDocument" WHERE "orderId" = ANY($1::text[])`, [
          e2eOrderIds,
        ]);
        await client.query(`DELETE FROM "OrderNote" WHERE "orderId" = ANY($1::text[])`, [
          e2eOrderIds,
        ]);
        await client.query(`DELETE FROM "OrderStatusHistory" WHERE "orderId" = ANY($1::text[])`, [
          e2eOrderIds,
        ]);
        await client.query(`DELETE FROM "Order" WHERE "id" = ANY($1::text[])`, [e2eOrderIds]);
      }
      await client.query(`DELETE FROM "StoredFile" WHERE "uploadedById" = ANY($1::text[])`, [
        e2eUserIds,
      ]);
    }

    const encryptedTotpSecret = await symmetricEncrypt({
      key: secret,
      data: "JBSWY3DPEHPK3PXP",
    });

    async function upsertAccount(cfg: (typeof E2E_ACCOUNTS)[keyof typeof E2E_ACCOUNTS]) {
      const hashed = await hashPassword(cfg.password);
      const existing = await client.query<{ id: string }>(
        `SELECT "id" FROM "User" WHERE "email" = $1`,
        [cfg.email],
      );
      const userId =
        existing.rows[0]?.id ??
        `e2e_${cfg.role.toLowerCase()}_${cfg.email.split("@")[0]?.replace(/[^a-z0-9]/g, "")}`;

      if (existing.rows.length === 0) {
        await client.query(
          `INSERT INTO "User" ("id", "name", "email", "emailVerified", "role", "isActive", "twoFactorEnabled", "createdAt", "updatedAt")
           VALUES ($1, $2, $3, true, $4, true, $5, NOW(), NOW())`,
          [userId, cfg.name, cfg.email, cfg.role, cfg.with2fa],
        );
      } else {
        await client.query(
          `UPDATE "User" SET "name" = $2, "role" = $3, "emailVerified" = true, "isActive" = true, "twoFactorEnabled" = $4, "updatedAt" = NOW() WHERE "id" = $1`,
          [userId, cfg.name, cfg.role, cfg.with2fa],
        );
      }

      const acc = await client.query<{ id: string }>(
        `SELECT "id" FROM "Account" WHERE "userId" = $1 AND "providerId" = 'credential'`,
        [userId],
      );
      if (acc.rows.length === 0) {
        await client.query(
          `INSERT INTO "Account" ("id", "accountId", "providerId", "userId", "password", "createdAt", "updatedAt")
           VALUES ($1, $2, 'credential', $2, $3, NOW(), NOW())`,
          [`acc_${userId}`, userId, hashed],
        );
      } else {
        await client.query(
          `UPDATE "Account" SET "password" = $2, "updatedAt" = NOW() WHERE "id" = $1`,
          [acc.rows[0]!.id, hashed],
        );
      }

      if (cfg.with2fa) {
        const encryptedBackup = await symmetricEncrypt({
          key: secret,
          data: JSON.stringify(cfg.backupCodes),
        });
        const tf = await client.query<{ id: string }>(
          `SELECT "id" FROM "TwoFactor" WHERE "userId" = $1`,
          [userId],
        );
        if (tf.rows.length === 0) {
          await client.query(
            `INSERT INTO "TwoFactor" ("id", "secret", "backupCodes", "verified", "userId")
             VALUES ($1, $2, $3, true, $4)`,
            [`tf_${userId}`, encryptedTotpSecret, encryptedBackup, userId],
          );
        } else {
          await client.query(
            `UPDATE "TwoFactor" SET "secret" = $2, "backupCodes" = $3, "verified" = true WHERE "id" = $1`,
            [tf.rows[0]!.id, encryptedTotpSecret, encryptedBackup],
          );
        }
      }
      return userId;
    }

    await upsertAccount(E2E_ACCOUNTS.admin);
    await upsertAccount(E2E_ACCOUNTS.director);
    await upsertAccount(E2E_ACCOUNTS.staff);
    await upsertAccount(E2E_ACCOUNTS.client1);
    await upsertAccount(E2E_ACCOUNTS.client2);

    // Kategori & Paket Layanan sintetis untuk alur order E2E.
    const catId = "e2e_service_cat_01";
    await client.query(
      `INSERT INTO "ServiceCategory" ("id", "slug", "name", "summary", "isActive", "sortOrder", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, 'Kategori sintetis untuk pengujian E2E', true, 99, NOW(), NOW())
       ON CONFLICT ("slug") DO UPDATE SET "name" = EXCLUDED."name", "summary" = EXCLUDED."summary", "isActive" = true, "updatedAt" = NOW()`,
      [catId, E2E_PACKAGE.categorySlug, E2E_PACKAGE.categoryName],
    );
    const catRow = await client.query<{ id: string }>(
      `SELECT "id" FROM "ServiceCategory" WHERE "slug" = $1`,
      [E2E_PACKAGE.categorySlug],
    );
    const resolvedCatId = catRow.rows[0]!.id;

    const formSchema = [
      {
        name: "namaPerusahaan",
        label: "Nama Badan Usaha Uji",
        type: "text",
        required: true,
        placeholder: "PT Sintetis Nusantara",
      },
      {
        name: "catatanPemohon",
        label: "Ringkasan Kebutuhan",
        type: "textarea",
        required: false,
      },
    ];

    const pkgId = "e2e_service_pkg_01";
    await client.query(
      `INSERT INTO "ServicePackage" ("id", "categoryId", "slug", "name", "summary", "priceFrom", "estimatedDays", "formSchema", "isActive", "sortOrder", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, 'Paket layanan sintetis untuk pengujian Playwright.', $5, '5–7 hari kerja', $6::jsonb, true, 99, NOW(), NOW())
       ON CONFLICT ("slug") DO UPDATE
       SET "categoryId" = EXCLUDED."categoryId",
           "name" = EXCLUDED."name",
           "priceFrom" = EXCLUDED."priceFrom",
           "formSchema" = EXCLUDED."formSchema",
           "isActive" = true,
           "updatedAt" = NOW()`,
      [
        pkgId,
        resolvedCatId,
        E2E_PACKAGE.packageSlug,
        E2E_PACKAGE.packageName,
        E2E_PACKAGE.priceFrom,
        JSON.stringify(formSchema),
      ],
    );

    const pkgRow = await client.query<{ id: string }>(
      `SELECT "id" FROM "ServicePackage" WHERE "slug" = $1`,
      [E2E_PACKAGE.packageSlug],
    );
    const resolvedPkgId = pkgRow.rows[0]!.id;

    const reqRow = await client.query<{ id: string }>(
      `SELECT "id" FROM "PackageRequirement" WHERE "packageId" = $1`,
      [resolvedPkgId],
    );
    if (reqRow.rows.length === 0) {
      await client.query(
        `INSERT INTO "PackageRequirement" ("id", "packageId", "label", "description", "isRequired", "acceptedMime", "maxFiles", "sortOrder")
         VALUES ($1, $2, $3, 'Unggah PNG atau PDF sintetis', true, $4, 2, 1)`,
        [
          "e2e_pkg_req_01",
          resolvedPkgId,
          E2E_PACKAGE.requirementLabel,
          ["application/pdf", "image/png", "image/jpeg"],
        ],
      );
    }

    return { packageId: resolvedPkgId };
  } finally {
    await client.end();
  }
}

export function readCapturedEmails(): Array<{ to: string[]; subject: string; snippet: string }> {
  const logPath = process.env.E2E_SMTP_LOG;
  if (!logPath || !fs.existsSync(logPath)) return [];
  const raw = fs.readFileSync(path.resolve(logPath), "utf8").trim();
  if (!raw) return [];
  return raw.split(/\r?\n/).map((line) => JSON.parse(line));
}
