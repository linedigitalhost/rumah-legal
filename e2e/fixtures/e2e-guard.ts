export class E2eGuardError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "E2eGuardError";
  }
}

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);
const E2E_DB_NAME_PATTERN = /^(?:[a-z0-9_-]+_e2e|e2e_[a-z0-9_-]+|rumahlegal_e2e)$/i;

export function isLoopbackHost(hostname: string): boolean {
  return LOOPBACK_HOSTS.has(hostname.trim().toLowerCase());
}

export function isDedicatedE2eDbName(dbName: string): boolean {
  const clean = dbName.trim();
  if (!clean) return false;
  return E2E_DB_NAME_PATTERN.test(clean);
}

export type SafeE2eConfig = {
  baseURL: string;
  databaseUrl: string;
  databaseName: string;
  storageDir: string;
  smtpHost: string;
};

/**
 * Penjaga fail-closed sebelum fixture E2E terhubung ke database atau memutasi data.
 * Menolak eksekusi bila:
 * - opt-in `E2E_ALLOW_MUTATION=1` tidak disetel,
 * - `baseURL` tidak valid atau bukan host loopback,
 * - `DATABASE_URL` bukan host loopback atau nama DB bukan nama khusus E2E (mis. `*_e2e`),
 * - `STORAGE_DIR` kosong atau mengarah ke direktori produksi `/DATA/...`,
 * - `SMTP_HOST` kosong atau bukan loopback mock SMTP,
 * - mode produksi payment gateway aktif (`DUITKU_IS_PRODUCTION=true`).
 */
export function assertSafeE2eEnvironment(
  env: Record<string, string | undefined>,
  options: { defaultBaseURL?: string } = {},
): SafeE2eConfig {
  if (env.E2E_ALLOW_MUTATION !== "1") {
    throw new E2eGuardError(
      "DITOLAK (fail-closed): setel E2E_ALLOW_MUTATION=1 secara eksplisit untuk menjalankan mutasi fixture E2E.",
    );
  }

  const rawBaseUrl = (env.E2E_BASE_URL || options.defaultBaseURL || "").trim();
  if (!rawBaseUrl) {
    throw new E2eGuardError("DITOLAK (fail-closed): E2E_BASE_URL wajib diisi.");
  }

  let parsedBase: URL;
  try {
    parsedBase = new URL(rawBaseUrl);
  } catch {
    throw new E2eGuardError(`DITOLAK (fail-closed): E2E_BASE_URL tidak valid (${rawBaseUrl}).`);
  }
  if (!["http:", "https:"].includes(parsedBase.protocol) || !isLoopbackHost(parsedBase.hostname)) {
    throw new E2eGuardError(
      `DITOLAK (fail-closed): E2E_BASE_URL wajib memakai host loopback, diterima "${parsedBase.hostname}".`,
    );
  }

  const rawDbUrl = (env.DATABASE_URL || "").trim();
  if (!rawDbUrl) {
    throw new E2eGuardError("DITOLAK (fail-closed): DATABASE_URL wajib diisi untuk E2E.");
  }

  let parsedDb: URL;
  try {
    parsedDb = new URL(rawDbUrl);
  } catch {
    throw new E2eGuardError("DITOLAK (fail-closed): DATABASE_URL bukan URL PostgreSQL yang valid.");
  }
  if (!["postgres:", "postgresql:"].includes(parsedDb.protocol)) {
    throw new E2eGuardError(
      `DITOLAK (fail-closed): skema DATABASE_URL harus postgres/postgresql, diterima "${parsedDb.protocol}".`,
    );
  }
  if (!isLoopbackHost(parsedDb.hostname)) {
    throw new E2eGuardError(
      `DITOLAK (fail-closed): host DATABASE_URL wajib loopback, diterima "${parsedDb.hostname}".`,
    );
  }

  const dbName = decodeURIComponent(parsedDb.pathname.replace(/^\/+/, ""));
  if (!isDedicatedE2eDbName(dbName)) {
    throw new E2eGuardError(
      `DITOLAK (fail-closed): nama database "${dbName || "(kosong)"}" bukan database khusus E2E (wajib berakhiran _e2e atau awalan e2e_, mis. rumahlegal_e2e).`,
    );
  }

  const storageDir = (env.STORAGE_DIR || "").trim();
  if (!storageDir) {
    throw new E2eGuardError("DITOLAK (fail-closed): STORAGE_DIR terisolasi wajib diisi.");
  }
  const normalizedStorage = storageDir.replaceAll("\\", "/").toLowerCase();
  if (
    normalizedStorage.includes("/data/appdata/") ||
    normalizedStorage === "./.data/files" ||
    normalizedStorage === ".data/files"
  ) {
    throw new E2eGuardError(
      `DITOLAK (fail-closed): STORAGE_DIR "${storageDir}" mengarah ke path produksi/default.`,
    );
  }

  const smtpHost = (env.SMTP_HOST || "").trim();
  if (!smtpHost || !isLoopbackHost(smtpHost)) {
    throw new E2eGuardError(
      `DITOLAK (fail-closed): SMTP_HOST wajib memakai mock SMTP loopback, diterima "${smtpHost || "(kosong)"}".`,
    );
  }

  if (env.DUITKU_IS_PRODUCTION === "true") {
    throw new E2eGuardError("DITOLAK (fail-closed): DUITKU_IS_PRODUCTION=true dilarang pada E2E.");
  }

  return {
    baseURL: parsedBase.toString().replace(/\/+$/, ""),
    databaseUrl: rawDbUrl,
    databaseName: dbName,
    storageDir,
    smtpHost,
  };
}
