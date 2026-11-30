import { expect, test } from '@playwright/test';
import { Chat } from './pages/chat';
import { InitialView } from './pages/initial-view';
import { mobileDevice, openACE, openLiveChat } from './support/setup';

test('Send is disabled for empty and whitespace-only drafts', { tag: '@general' }, async ({ page }) => {
  await openACE(page);
  const chat = new Chat(page);
  const input = chat.input;
  const send = chat.sendButton;

  await expect(input).toHaveValue('');
  await expect(send).toBeDisabled();

  await input.fill('   ');
  await expect(input).toHaveValue('   ');
  await expect(send).toBeDisabled();
});

test('Chat history drawer controls are reachable by keyboard', { tag: ['@general', '@mobile'] }, async ({ browser }) => {
  const page = await browser.newPage(mobileDevice);
  try {
    await openACE(page);
    const chat = new Chat(page);
    await chat.input.tap();
    const history = chat.view;
    await expect(history).toBeVisible();

    await page.keyboard.press('Tab');
    await expect(chat.drawerNewChat).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(chat.closeHistory).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(history).toBeHidden();
  } finally {
    await page.close();
  }
});

const listingQuestion = 'How do I post a rental listing on Zillow?';
const screeningQuestion = 'How do I screen applicants in Zillow Rental Manager?';

test.skip('New chat clears the current answer and preserves earlier history', { tag: '@critical' }, async ({ page }) => {
  await openLiveChat(page);
  const chat = new Chat(page);
  await createChat(chat, listingQuestion);

  await chat.newChat.click();

  await expect(chat.input).toHaveValue('');
  await expect(chat.question(listingQuestion)).toBeHidden();
  await expect(chat.historyEntry(listingQuestion)).toBeVisible();
});

test.skip('Selecting an older entry reopens its matching question and answer', { tag: '@critical' }, async ({ page }) => {
  await openLiveChat(page);
  const chat = new Chat(page);
  const firstReply = await createChat(chat, listingQuestion);
  await createChat(chat, screeningQuestion);

  await chat.historyEntry(listingQuestion).click();

  const reopened = chat.question(listingQuestion);
  await expect(reopened).toBeVisible();
  await expect.poll(() => chat.readReply(listingQuestion)).toContain(firstReply);
  await expect(chat.question(screeningQuestion)).toBeHidden();
});

test.skip('Deleting one chat keeps the other chat in history', { tag: '@critical' }, async ({ page }) => {
  await openLiveChat(page);
  const chat = new Chat(page);
  await createChat(chat, listingQuestion);
  await createChat(chat, screeningQuestion);

  await chat.removeEntry(screeningQuestion).click();

  await expect(chat.historyEntry(screeningQuestion)).toBeHidden();
  await expect(chat.historyEntry(listingQuestion)).toBeVisible();
});

test.skip('Clear all removes the saved entries and shows the empty state', { tag: '@critical' }, async ({ page }) => {
  await openLiveChat(page);
  const chat = new Chat(page);
  await createChat(chat, listingQuestion);
  await createChat(chat, screeningQuestion);
  const clearAll = chat.clearAll;

  await clearAll.click();

  await expect(chat.historyEntry(listingQuestion)).toBeHidden();
  await expect(chat.historyEntry(screeningQuestion)).toBeHidden();
  await expect(clearAll).toBeHidden();
  await expect(chat.emptyState).toBeVisible();
});

test.skip('Chat shows an error offline and can recover after reconnecting', { tag: '@critical' }, async ({ page, context }) => {
  await openACE(page);
  const chat = new Chat(page);

  await context.setOffline(true);
  try {
    await chat.input.fill(listingQuestion);
    await chat.sendButton.click();
    await expect(chat.failure).toBeVisible();
  } finally {
    await context.setOffline(false);
  }

  await chat.closeToast.click();
  await chat.newChat.click();
  await createChat(chat, listingQuestion);
  await expect(chat.failure).toBeHidden();
});

test.skip('A visitor can scroll to and reopen an older chat', { tag: '@general' }, async ({ page }) => {
  await openACE(page);
  const chat = new Chat(page);
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1280, height: 390 });
  const firstReply = await createChat(chat, listingQuestion);
  for (const question of [
    'How can I update the rent on my listing?',
    'Can I add a 3D tour to a rental listing?',
    'How do I collect rent through Zillow?',
    'Can I use Zillow to create a lease?',
  ]) {
    await createChat(chat, question);
  }

  const older = chat.historyEntry(listingQuestion);
  await expect(older).not.toBeInViewport();
  await older.scrollIntoViewIfNeeded();
  await expect(older).toBeInViewport();
  await older.click();

  await expect.poll(() => chat.readReply(listingQuestion)).toContain(firstReply);
});

test.skip('Back closes the chat view and leaves history accessible', { tag: '@general' }, async ({ page }) => {
  await openLiveChat(page);
  const chat = new Chat(page);
  await createChat(chat, listingQuestion);

  await chat.back.click();

  await expect(chat.sidebar).toBeHidden();
  await expect(new InitialView(page).heading).toBeVisible();
  await expect(chat.openHistory).toBeVisible();
});

test.skip('Clicking a Zillow source in a reply starts navigation to its URL', { tag: '@general' }, async ({ page, context }) => {
  await openLiveChat(page);
  const chat = new Chat(page);
  await createChat(chat, listingQuestion);
  await chat.sources.click();
  const source = chat.zillowSource;
  await expect(source, 'The real reply includes an official Zillow link').toBeVisible();

  const href = await source.getAttribute('href');
  let navigationStarted = false;
  context.on('request', request => {
    if (request.isNavigationRequest() && request.url() === href) navigationStarted = true;
  });

  await source.click();
  await expect.poll(() => navigationStarted, { message: 'The source starts navigation to its URL' }).toBe(true);
});

async function createChat(chat: Chat, question: string) {
  await chat.submitAndCapture(question);
  await expect(chat.stopGenerating).toBeHidden({ timeout: 40_000 });
  const answer = (await chat.readReply(question)).trim();
  expect(answer, 'The finished reply has visible content').not.toBe('');
  return answer.split('\n')[0];
}
