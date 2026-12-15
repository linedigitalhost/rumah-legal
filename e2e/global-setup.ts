import type { FullConfig } from "@playwright/test";

import { assertSafeE2eEnvironment } from "./fixtures/e2e-guard";
import { startMockSmtp } from "./fixtures/mock-smtp";
import { resetAndSeedSyntheticE2eData } from "./fixtures/synthetic";

export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0]?.use?.baseURL;
  assertSafeE2eEnvironment(process.env, { defaultBaseURL: baseURL });

  // SMTP tiruan bawaan, kecuali E2E_EXTERNAL_SMTP=1 (mock dijalankan sendiri).
  const logPath = process.env.E2E_SMTP_LOG;
  const smtp =
    logPath && process.env.E2E_EXTERNAL_SMTP !== "1"
      ? await startMockSmtp(Number(process.env.SMTP_PORT || 2526), logPath)
      : null;

  await resetAndSeedSyntheticE2eData();

  return async () => {
    await new Promise<void>((resolve) => (smtp ? smtp.close(() => resolve()) : resolve()));
  };
}
