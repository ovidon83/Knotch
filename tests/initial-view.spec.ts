import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { submitAndCapture } from './support/chat';
import { mobileDevice, openACE } from './support/fixtures';
import { chat, heroSelector, primaryLinks, rolePickerName, roles } from './support/zillow';

test('Rental Solutions opens with the role picker and primary links', { tag: '@happy' }, async ({ page }) => {
  await openACE({ page });
  await expect(page.getByRole('heading', { name: 'Rental property solutions for every portfolio size' })).toBeVisible();
  await expect(page.getByRole('group', { name: rolePickerName })).toBeVisible();

  const hero = page.locator(heroSelector);
  for (const { name, destination } of Object.values(primaryLinks)) {
    const link = hero.getByRole('link', { name });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', destination);
  }
});

test('Guest sends a first chat message and gets a visible reply without an error', { tag: '@happy' }, async ({ page }, info) => {
  const optedIn = process.env.ACE_RUN_BROWSER_CHAT === '1';
  test.skip(!optedIn || Boolean(process.env.CI) || info.retry > 0 || info.repeatEachIndex > 0,
    'One live chat submission requires explicit local opt-in.');

  const remaining = Number(process.env.ACE_LIVE_SESSIONS_REMAINING);
  if (!Number.isInteger(remaining) || remaining < 1 || remaining > 50) {
    throw new Error('Set ACE_LIVE_SESSIONS_REMAINING to the verified remaining budget before opting in.');
  }

  test.setTimeout(90_000);
  await openACE({ page });
  await submitAndCapture(page, 'Where do I start as a new landlord?');
});

test('Clicking a primary hero link starts navigation to its URL', { tag: '@critical' }, async ({ page, context }) => {
  await openACE({ page });
  const hero = page.locator(heroSelector);
  for (const { name, destination } of Object.values(primaryLinks)) {
    const link = hero.getByRole('link', { name });
    await expect(link).toHaveAttribute('href', destination);
    let navigationStarted = false;
    await context.route(destination, async route => {
      if (route.request().isNavigationRequest()) navigationStarted = true;
      await route.fulfill({ status: 204 });
    });

    await link.click();
    await expect.poll(() => navigationStarted, { message: `Click starts navigation to ${destination}` }).toBe(true);
  }
});

test('Guest can expand and collapse the pricing FAQ', { tag: '@general' }, async ({ page }) => {
  await openACE({ page });
  const name = 'Does it cost money to list a rental?';
  const question = page.getByRole('button', { name, exact: true });
  const answer = page.getByRole('region', { name, exact: true });

  await question.click();
  await expect(answer.getByText(/posting on Zillow Rental Manager is free to start/i)).toBeVisible();

  await question.click();
  await expect(question).toHaveAttribute('aria-expanded', 'false');
  await expect(answer).toBeHidden();
});

test('Tab moves from the primary links to the role picker', { tag: '@general' }, async ({ page }) => {
  await openACE({ page });
  const sales = page.locator(heroSelector).getByRole('link', { name: primaryLinks.sales.name });
  await sales.focus();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('group', { name: rolePickerName, exact: true })
    .getByRole('button', { name: roles.landlord.option })).toBeFocused();
});

test('Initial ACE view is scanned for accessibility findings', { tag: '@general' }, async ({ page }, info) => {
  await openACE({ page });
  await expect(page.getByRole('heading', { name: 'Frequently asked questions', exact: true })).toBeVisible();
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  await info.attach('axe-results', { body: JSON.stringify(result), contentType: 'application/json' });
  expect(result.passes.length, 'The scan evaluated the rendered page').toBeGreaterThan(0);
  for (const violation of result.violations) {
    info.annotations.push({ type: 'accessibility', description: violation.id });
  }
});

test('The role picker and chat input are reachable on mobile', { tag: ['@critical', '@mobile'] }, async ({ browser }) => {
  const page = await browser.newPage(mobileDevice);
  try {
    await openACE({ page });
    const landlord = page.getByRole('button', { name: roles.landlord.option });
    await landlord.scrollIntoViewIfNeeded();
    await expect(landlord).toBeInViewport();

    const input = page.getByRole('textbox', { name: chat.input, exact: true });
    await input.tap();
    await expect(page.getByRole('dialog', { name: chat.history, exact: true })).toBeVisible();
    await input.tap();
    await expect(input).toBeFocused();
    await expect(input).toBeInViewport();
  } finally {
    await page.close();
  }
});
