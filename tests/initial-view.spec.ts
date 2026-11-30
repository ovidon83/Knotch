import AxeBuilder from '@axe-core/playwright';
import { devices, expect, test } from '@playwright/test';
import { approvedRun, captureCase, chatSmokeId, loadCaptureCases } from '../evals/capture';
import { openACE } from './support/fixtures';
import { chat, listingUrl, salesUrl } from './support/zillow';

const primaryLinks = [
  { name: /^Post your first listing free\b/, destination: listingUrl },
  { name: /^Contact sales\b/, destination: salesUrl },
];

test.beforeEach(async ({ page }, info) => {
  // Live capture handles navigation after approval.
  if (!info.tags.includes('@live')) await openACE({ page });
});

test('Rental Solutions opens with the role picker and primary links', { tag: '@happy' }, async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Rental property solutions for every portfolio size' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'See how Rentals Network can help you most' })).toBeVisible();

  const hero = page.locator('#section-landing_page__hero');
  for (const { name, destination } of primaryLinks) {
    const link = hero.getByRole('link', { name });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', destination);
  }
});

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

test('Clicking a primary hero link starts navigation to its URL', { tag: '@critical' }, async ({ page, context }) => {
  const hero = page.locator('#section-landing_page__hero');
  for (const { name, destination } of primaryLinks) {
    const link = hero.getByRole('link', { name });
    await expect(link).toHaveAttribute('href', destination);
    await context.route(destination, route => route.fulfill({ status: 204 }));

    await Promise.all([
      context.waitForEvent('request', {
        predicate: request => request.isNavigationRequest() && request.url() === destination,
        timeout: 8_000,
      }),
      link.click(),
    ]);
  }
});

test('Guest can expand and collapse the pricing FAQ', { tag: '@general' }, async ({ page }) => {
  const name = 'Does it cost money to list a rental?';
  const question = page.getByRole('button', { name, exact: true });
  const answer = page.getByRole('region', { name, exact: true });

  await question.click();
  await expect(answer.getByText(/posting on Zillow Rental Manager is free to start/i)).toBeVisible();

  await question.click();
  await expect(question).toHaveAttribute('aria-expanded', 'false');
  await expect(answer).toBeHidden();
});

test('Guest cannot send an empty chat message', { tag: '@general' }, async ({ page }) => {
  await expect(page.getByRole('textbox', { name: chat.input, exact: true })).toHaveValue('');
  await expect(page.getByRole('button', { name: chat.send, exact: true })).toBeDisabled();
});

test('Initial ACE view is scanned for accessibility findings', { tag: '@general' }, async ({ page }, info) => {
  await expect(page.getByRole('heading', { name: 'Frequently asked questions', exact: true })).toBeVisible();
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  await info.attach('axe-results', { body: JSON.stringify(result), contentType: 'application/json' });
  expect(result.passes.length, 'The scan evaluated the rendered page').toBeGreaterThan(0);
  for (const violation of result.violations) {
    info.annotations.push({ type: 'accessibility', description: violation.id });
  }
});

test.describe('Mobile initial view', () => {
  const { viewport, deviceScaleFactor, isMobile, hasTouch, userAgent } = devices['Pixel 7'];
  test.use({ viewport, deviceScaleFactor, isMobile, hasTouch, userAgent });

  test('The role picker and chat input are reachable on mobile', { tag: '@general' }, async ({ page }) => {
    const landlord = page.getByRole('button', { name: /individual landlord/i });
    await landlord.scrollIntoViewIfNeeded();
    await expect(landlord).toBeInViewport();

    const input = page.getByRole('textbox', { name: chat.input, exact: true });
    await input.tap();
    await expect(page.getByRole('dialog', { name: 'Your history', exact: true })).toBeVisible();
    await input.tap();
    await expect(input).toBeFocused();
    await expect(input).toBeInViewport();
  });
});
