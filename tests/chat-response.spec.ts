import { test } from '@playwright/test';
import { approvedRun, captureCase, chatSmokeId, loadCaptureCases } from '../evals/capture';

test('Guest sends a first chat message and gets a visible reply without an error', { tag: ['@happy', '@live'] }, async ({ page }) => {
  if (!approvedRun) {
    test.skip(true, 'Use the local interactive eval:smoke command.');
    return;
  }

  const scenario = loadCaptureCases(approvedRun).find(item => item.id === chatSmokeId);
  if (!scenario) {
    test.skip(true, 'The live smoke case is outside this eval selection.');
    return;
  }

  await captureCase(page, scenario, 1, approvedRun);
});
