import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { Chat } from './pages/chat';
import { InitialView } from './pages/initial-view';
import { RoleView } from './pages/role-view';
import { mobileDevice, openACE } from './support/setup';
import { primaryLinks, roles } from './support/zillow';

test('Rental Solutions renders its core content and controls', { tag: '@happy' }, async ({ page }) => {
  await openACE(page);
  const view = new InitialView(page);
  await expect(view.heading).toBeVisible();
  await expect(new RoleView(page).picker).toBeVisible();
  await expect(view.comparison).toBeVisible();
  await expect(view.rentalManager).toBeVisible();
  await expect(view.faqHeading).toBeVisible();
  await expect(view.video).toBeVisible();
  await expect(new Chat(page).input).toBeVisible();

  for (const { name, destination } of Object.values(primaryLinks)) {
    const link = view.primaryLink(name);
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', destination);
  }
});

test.skip('Guest sends a first chat message and gets a visible reply without an error', { tag: '@happy' }, async ({ page }) => {
  test.setTimeout(90_000);
  await openACE(page);
  await new Chat(page).submitAndCapture('Where do I start as a new landlord?');
});

test('Clicking a primary hero link starts navigation to its URL', { tag: '@critical' }, async ({ page, context }) => {
  await openACE(page);
  const view = new InitialView(page);
  for (const { name, destination } of Object.values(primaryLinks)) {
    const link = view.primaryLink(name);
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
  await openACE(page);
  const name = 'Does it cost money to list a rental?';
  const view = new InitialView(page);
  const question = view.faqQuestion(name);
  const answer = view.faqAnswer(name);

  await question.click();
  await expect(answer.getByText(/posting on Zillow Rental Manager is free to start/i)).toBeVisible();

  await question.click();
  await expect(answer).toBeHidden();
});

test('Tab moves from the primary links to the role picker', { tag: '@general' }, async ({ page }) => {
  await openACE(page);
  const sales = new InitialView(page).primaryLink(primaryLinks.sales.name);
  await sales.focus();
  await page.keyboard.press('Tab');
  await expect(new RoleView(page).option(roles.landlord.option)).toBeFocused();
});

test('Initial ACE view is scanned for accessibility findings', { tag: '@general' }, async ({ page }, info) => {
  await openACE(page);
  await expect(new InitialView(page).faqHeading).toBeVisible();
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
    await openACE(page);
    const landlord = new RoleView(page).option(roles.landlord.option);
    await landlord.scrollIntoViewIfNeeded();
    await expect(landlord).toBeInViewport();

    const chat = new Chat(page);
    await chat.input.tap();
    await expect(chat.view).toBeVisible();
    await chat.input.tap();
    await expect(chat.input).toBeFocused();
    await expect(chat.input).toBeInViewport();
  } finally {
    await page.close();
  }
});
