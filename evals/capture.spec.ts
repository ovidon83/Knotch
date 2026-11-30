import { test } from '@playwright/test';
import { approvedRun, captureCase, chatSmokeId, loadCaptureCases } from './capture';

const cases = loadCaptureCases(approvedRun).filter(scenario => scenario.id !== chatSmokeId);

for (const scenario of cases) {
  for (let trial = 1; trial <= scenario.trials; trial++) {
    test(`${scenario.id} attempt ${trial}`, { tag: '@live' }, async ({ page }) => {
      if (!approvedRun) {
        test.skip(true, 'Use the local interactive eval:capture command.');
        return;
      }
      await captureCase(page, scenario, trial, approvedRun);
    });
  }
}
