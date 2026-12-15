import type { FullConfig } from "@playwright/test";

import { assertSafeE2eEnvironment } from "./fixtures/e2e-guard";
import { resetAndSeedSyntheticE2eData } from "./fixtures/synthetic";

export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0]?.use?.baseURL;
  assertSafeE2eEnvironment(process.env, { defaultBaseURL: baseURL });
  await resetAndSeedSyntheticE2eData();
}
