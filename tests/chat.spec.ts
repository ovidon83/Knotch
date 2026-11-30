import { expect, test, type Page } from '@playwright/test';
import { readVisibleReply, submitAndCapture } from './support/chat';
import { mobileDevice, openACE, openLiveChat } from './support/fixtures';
import { chat, initialHeading } from './support/zillow';

test('Send is disabled for empty and whitespace-only drafts', { tag: '@general' }, async ({ page }) => {
  await openACE({ page });
  const input = page.getByRole('textbox', { name: chat.input, exact: true });
  const send = page.getByRole('button', { name: chat.send, exact: true });

  await expect(input).toHaveValue('');
  await expect(send).toBeDisabled();

  await input.fill('   ');
  await expect(input).toHaveValue('   ');
  await expect(send).toBeDisabled();
});

test('Chat history drawer controls are reachable by keyboard', { tag: ['@general', '@mobile'] }, async ({ browser }) => {
  const page = await browser.newPage(mobileDevice);
  try {
    await openACE({ page });
    await page.getByRole('textbox', { name: chat.input, exact: true }).tap();
    const history = page.getByRole('dialog', { name: chat.history, exact: true });
    await expect(history).toBeVisible();

    await page.keyboard.press('Tab');
    await expect(history.getByRole('button', { name: 'New chat', exact: true, disabled: false })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(history.getByRole('button', { name: 'Close your history', exact: true })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(history).toBeHidden();
  } finally {
    await page.close();
  }
});

const first = 'How do I post a rental listing on Zillow?';
const second = 'How do I screen applicants in Zillow Rental Manager?';
const liveBudget = 16;

test.describe('Live chat history', () => {
  test.skip(process.env.ACE_RUN_LIVE_CHAT_TESTS !== '1' || !!process.env.CI,
    'Run locally only with approval for the live chat history suite.');
  test.describe.configure({ retries: 0, timeout: 120_000 });
  test.use({ serviceWorkers: 'block' });

  test.beforeAll(() => {
    const remaining = Number(process.env.ACE_LIVE_SESSIONS_REMAINING);
    if (!Number.isInteger(remaining) || remaining < liveBudget || remaining > 50) {
      throw new Error(`Set ACE_LIVE_SESSIONS_REMAINING to the verified count (at least ${liveBudget} for this suite).`);
    }
  });

  test.beforeEach(async ({ page }, info) => {
    test.skip(info.retry > 0 || info.repeatEachIndex > 0, 'Each approved case runs once.');
    await openLiveChat({ page });
  });

  test('New chat clears the current answer and preserves earlier history', { tag: '@critical' }, async ({ page }) => {
    await getReply(page, first);
    const sidebar = history(page);

    await sidebar.getByRole('button', { name: 'New chat', exact: true }).click();

    await expect(composer(page)).toHaveValue('');
    await expect(questionHeading(page, first)).toBeHidden();
    await expect(sidebar.getByRole('button', { name: first, exact: true })).toBeVisible();
  });

  test('Selecting an older entry reopens its matching question and answer', { tag: '@critical' }, async ({ page }) => {
    const firstReply = await getReply(page, first);
    await getReply(page, second);

    await history(page).getByRole('button', { name: first, exact: true }).click();

    const reopened = questionHeading(page, first);
    await expect(reopened).toBeVisible();
    await expect.poll(() => readVisibleReply(reopened)).toContain(firstReply);
    await expect(questionHeading(page, second)).toBeHidden();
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

  test('Chat shows an error offline and can recover after reconnecting', { tag: '@critical' }, async ({ page, context }) => {
    const notifications = page.getByRole('region', { name: /Notifications/ });
    const error = notifications.getByText('Conversation failed', { exact: true });

    await context.setOffline(true);
    try {
      await composer(page).fill(first);
      await page.getByRole('button', { name: chat.send, exact: true }).click();
      await expect(error).toBeVisible();
    } finally {
      await context.setOffline(false);
    }

    await notifications.getByRole('button', { name: 'Close toast', exact: true }).click();
    await history(page).getByRole('button', { name: 'New chat', exact: true }).click();
    await getReply(page, first);
    await expect(error).toBeHidden();
  });

  test('A visitor can scroll to and reopen an older chat', { tag: '@general' }, async ({ page }) => {
    test.setTimeout(300_000);
    await page.setViewportSize({ width: 1280, height: 390 });
    const firstReply = await getReply(page, first);
    for (const question of [
      'How can I update the rent on my listing?',
      'Can I add a 3D tour to a rental listing?',
      'How do I collect rent through Zillow?',
      'Can I use Zillow to create a lease?',
    ]) {
      await getReply(page, question);
    }

    const older = history(page).getByRole('button', { name: first, exact: true });
    await expect(older).not.toBeInViewport();
    await older.scrollIntoViewIfNeeded();
    await expect(older).toBeInViewport();
    await older.click();

    await expect.poll(() => readVisibleReply(questionHeading(page, first))).toContain(firstReply);
  });

  test('Back closes the chat view and leaves history accessible', { tag: '@general' }, async ({ page }) => {
    await getReply(page, first);
    const sidebar = history(page);

    await sidebar.getByRole('button', { name: 'Back', exact: true }).click();

    await expect(sidebar).toBeHidden();
    await expect(page.getByRole('heading', { name: initialHeading, exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Open your history/ })).toBeVisible();
  });

  test('Clicking a Zillow source in a reply starts navigation to its URL', { tag: '@general' }, async ({ page, context }) => {
    await getReply(page, 'How do I post my first rental listing? Please link to the official Zillow instructions.');
    const source = page.getByRole('dialog', { name: chat.history, exact: true })
      .getByRole('link').and(page.locator('a[href^="https://www.zillow.com/"]')).first();
    await expect(source, 'The real reply includes an official Zillow link').toBeVisible();

    const href = await source.getAttribute('href');
    let navigationStarted = false;
    context.on('request', request => {
      if (request.isNavigationRequest() && request.url() === href) navigationStarted = true;
    });

    await source.click();
    await expect.poll(() => navigationStarted, { message: 'The source starts navigation to its URL' }).toBe(true);
  });
});

function history(page: Page) {
  return page.getByRole('complementary', { name: chat.history, exact: true });
}

function composer(page: Page) {
  return page.getByRole('textbox', { name: chat.input, exact: true });
}

function questionHeading(page: Page, question: string) {
  return page.getByRole('heading', { name: question, exact: true });
}

async function getReply(page: Page, question: string) {
  await submitAndCapture(page, question);
  const view = page.getByRole('dialog', { name: chat.history, exact: true });
  await expect(view.getByRole('status').filter({ hasText: /Generating/i, visible: true })).toHaveCount(0);
  const answer = (await readVisibleReply(questionHeading(page, question))).trim();
  expect(answer, 'The finished reply has visible content').not.toBe('');
  return answer.split('\n')[0];
}
