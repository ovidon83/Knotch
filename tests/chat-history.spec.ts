import { expect, test, type Page } from '@playwright/test';
import { fixtureReply, openControlledChat, retryQuestion, sourceUrl } from './support/chat-fixture';
import { chat, initialHeading } from './support/zillow';

const first = 'Sample question one';
const second = 'Sample question two';

test.use({ serviceWorkers: 'block' });
test.beforeEach(openControlledChat);

test('New chat clears the current answer and preserves earlier history', { tag: '@critical' }, async ({ page }) => {
  await getReply(page, first);
  const sidebar = history(page);

  await sidebar.getByRole('button', { name: 'New chat', exact: true }).click();

  await expect(composer(page)).toHaveValue('');
  await expect(page.getByText(fixtureReply(first), { exact: true })).toBeHidden();
  await expect(sidebar.getByRole('button', { name: first, exact: true })).toBeVisible();
});

test('Selecting an older entry reopens its matching question and answer', { tag: '@critical' }, async ({ page }) => {
  await getReply(page, first);
  await getReply(page, second);

  await history(page).getByRole('button', { name: first, exact: true }).click();

  await expect(page.getByRole('heading', { name: first, exact: true })).toBeVisible();
  await expect(page.getByText(fixtureReply(first), { exact: true })).toBeVisible();
  await expect(page.getByText(fixtureReply(second), { exact: true })).toBeHidden();
});

test('Deleting one chat keeps the other chat in history', { tag: '@critical' }, async ({ page }) => {
  await getReply(page, first);
  await getReply(page, second);
  const sidebar = history(page);

  await sidebar.getByRole('button', { name: `Remove “${second}”`, exact: true }).click();

  await expect(sidebar.getByRole('button', { name: second, exact: true })).toBeHidden();
  await expect(sidebar.getByRole('button', { name: first, exact: true })).toBeVisible();
});

test('Clear all removes the saved entries', { tag: '@critical' }, async ({ page }) => {
  await getReply(page, first);
  await getReply(page, second);
  const sidebar = history(page);
  const clearAll = sidebar.getByRole('button', { name: 'Clear all', exact: true });

  await clearAll.click();

  await expect(sidebar.getByRole('button', { name: first, exact: true })).toBeHidden();
  await expect(sidebar.getByRole('button', { name: second, exact: true })).toBeHidden();
  await expect(clearAll).toBeHidden();
});

test('A failed request shows an error and a new attempt can succeed', { tag: '@critical' }, async ({ page }) => {
  await sendQuestion(page, retryQuestion);
  const notifications = page.getByRole('region', { name: /Notifications/ });
  const error = notifications.getByText('Conversation failed', { exact: true });
  await expect(error).toBeVisible();

  await notifications.getByRole('button', { name: 'Close toast', exact: true }).click();
  await expect(composer(page)).toBeEditable();
  await getReply(page, retryQuestion);

  await expect(error).toBeHidden();
});

test('A visitor can scroll to and reopen an older chat', { tag: '@general' }, async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1280, height: 540 });
  await getReply(page, first);
  for (let index = 2; index <= 12; index += 1) {
    await getReply(page, `Sample history question ${index}`);
  }
  const older = history(page).getByRole('button', { name: first, exact: true });

  await expect(older).not.toBeInViewport();
  await older.scrollIntoViewIfNeeded();
  await expect(older).toBeInViewport();
  await older.click();
  await expect(page.getByText(fixtureReply(first), { exact: true })).toBeVisible();
});

test('Back closes the chat view and leaves history accessible', { tag: '@general' }, async ({ page }) => {
  await getReply(page, first);
  const sidebar = history(page);

  await sidebar.getByRole('button', { name: 'Back', exact: true }).click();

  await expect(sidebar).toBeHidden();
  await expect(page.getByRole('heading', { name: initialHeading, exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Open your history/ })).toBeVisible();
});

test('Clicking a source in a reply starts navigation to its URL', { tag: '@general' }, async ({ page, context }) => {
  await getReply(page, first);
  const source = page.getByRole('link', { name: /^Sample source/ });
  await expect(source).toHaveAttribute('href', sourceUrl);
  let navigated = false;
  await context.route(sourceUrl, async route => {
    navigated = route.request().isNavigationRequest();
    await route.fulfill({ status: 204 });
  });

  await source.click();

  await expect.poll(() => navigated, { message: 'The source starts navigation to its expected URL' }).toBe(true);
});

function history(page: Page) {
  return page.getByRole('complementary', { name: chat.history, exact: true });
}

function composer(page: Page) {
  return page.getByRole('textbox', { name: chat.input, exact: true });
}

async function sendQuestion(page: Page, question: string) {
  await composer(page).fill(question);
  await page.getByRole('button', { name: chat.send, exact: true }).click();
}

async function getReply(page: Page, question: string) {
  await sendQuestion(page, question);
  await expect(page.getByText(fixtureReply(question), { exact: true })).toBeVisible();
}
