import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: '..',
  testMatch: ['**/evals/capture.spec.ts', '**/tests/initial-view.spec.ts'],
  grep: /@live(?:\s|$)/,
  workers: 1,
  retries: 0,
  timeout: 180_000,
  outputDir: process.env.ACE_EVAL_RUN_DIR ? `${process.env.ACE_EVAL_RUN_DIR}/traces` : '../eval-results/traces',
  use: {
    ...devices['Desktop Chrome'],
    trace: 'retain-on-failure',
    navigationTimeout: 20_000,
  },
});
