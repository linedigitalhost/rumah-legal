// Konfigurasi Prisma 7: URL database dibaca dari env, bukan dari schema.prisma.
import "dotenv/config";
import { defineConfig } from "prisma/config";

// `prisma generate` (dipanggil postinstall, CI, dan build Docker) tidak butuh database,
// jadi URL placeholder dipakai bila DATABASE_URL kosong. Perintah yang benar-benar
// terhubung ke database (migrate, seed, studio) akan gagal jelas bila env belum diisi.
const databaseUrl = process.env.DATABASE_URL ?? "postgresql://unset:unset@localhost:5432/unset";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: databaseUrl,
    // Hanya dipakai CI untuk memeriksa skema vs folder migrasi (`prisma migrate diff`).
    ...(process.env.SHADOW_DATABASE_URL
      ? { shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL }
      : {}),
  },
});
