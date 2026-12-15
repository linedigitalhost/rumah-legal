import { expect, test } from "@playwright/test";

import { assertSafeE2eEnvironment, E2eGuardError } from "./fixtures/e2e-guard";
import { resetAndSeedSyntheticE2eData } from "./fixtures/synthetic";

const SAFE_ENV = {
  E2E_ALLOW_MUTATION: "1",
  E2E_BASE_URL: "http://localhost:3101",
  DATABASE_URL: "postgres://postgres:postgres@localhost:5439/rumahlegal_e2e",
  STORAGE_DIR: "C:/temp/e2e-storage",
  SMTP_HOST: "127.0.0.1",
  BETTER_AUTH_SECRET: "secret-at-least-16-chars",
};

test.describe("T6.1 — Guard Keamanan Fail-Closed Sebelum Koneksi DB", () => {
  test("menolak konfigurasi tidak aman sebelum koneksi atau mutasi DB terjadi", async () => {
    // 1. Tanpa opt-in eksplisit E2E_ALLOW_MUTATION=1
    expect(() => assertSafeE2eEnvironment({ ...SAFE_ENV, E2E_ALLOW_MUTATION: undefined })).toThrow(
      E2eGuardError,
    );

    // 2. baseURL bukan loopback
    expect(() =>
      assertSafeE2eEnvironment({ ...SAFE_ENV, E2E_BASE_URL: "https://rumahlegal.example.com" }),
    ).toThrow(E2eGuardError);

    // 3. Host DATABASE_URL bukan loopback
    expect(() =>
      assertSafeE2eEnvironment({
        ...SAFE_ENV,
        DATABASE_URL: "postgres://postgres:postgres@10.0.0.25:5432/rumahlegal_e2e",
      }),
    ).toThrow(E2eGuardError);

    // 4. Nama database bukan database khusus E2E (menolak template1 & rumahlegal)
    expect(() =>
      assertSafeE2eEnvironment({
        ...SAFE_ENV,
        DATABASE_URL: "postgres://postgres:postgres@localhost:5439/rumahlegal",
      }),
    ).toThrow(E2eGuardError);
    expect(() =>
      assertSafeE2eEnvironment({
        ...SAFE_ENV,
        DATABASE_URL: "postgres://postgres:postgres@localhost:5439/template1",
      }),
    ).toThrow(E2eGuardError);

    // 5. SMTP bukan loopback atau STORAGE_DIR produksi
    expect(() => assertSafeE2eEnvironment({ ...SAFE_ENV, SMTP_HOST: "smtp.example.com" })).toThrow(
      E2eGuardError,
    );
    expect(() =>
      assertSafeE2eEnvironment({ ...SAFE_ENV, STORAGE_DIR: "/DATA/AppData/rumah-legal/files" }),
    ).toThrow(E2eGuardError);

    // 6. Pemanggilan resetAndSeedSyntheticE2eData langsung dengan env non-E2E gagal SEBELUM koneksi DB
    const prevDb = process.env.DATABASE_URL;
    try {
      process.env.DATABASE_URL = "postgres://postgres:postgres@192.168.1.99:5432/rumahlegal";
      await expect(resetAndSeedSyntheticE2eData()).rejects.toThrow(E2eGuardError);
    } finally {
      process.env.DATABASE_URL = prevDb;
    }

    // 7. Konfigurasi sintetis yang valid lolos
    const validated = assertSafeE2eEnvironment(SAFE_ENV);
    expect(validated.databaseName).toBe("rumahlegal_e2e");
  });
});
