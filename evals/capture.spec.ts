import { test } from '@playwright/test';
import { approvedRun, captureCase, loadCaptureCases } from './capture';

const cases = loadCaptureCases(approvedRun);

for (const scenario of cases) {
  for (let trial = 1; trial <= scenario.trials; trial++) {
    test(`${scenario.id} attempt ${trial}`, async ({ page }) => {
      if (!approvedRun) {
        test.skip(true, 'Use the local interactive eval:capture command.');
        return;
      }
      await captureCase(page, scenario, trial, approvedRun);
    });
  }
}
