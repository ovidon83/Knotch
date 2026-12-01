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

test('Chat shows a request failure and recovers on retry', { tag: '@critical' }, async ({ browser }) => {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  const question = 'Sample question for the recovery check';
  const reply = 'Sample reply after retry';
  let intercepted = 0;
  try {
    await context.route('**/*', async route => {
      const request = route.request();
      const url = new URL(request.url());
      const method = request.method();
      if (url.pathname.startsWith('/api/agent/chat')) {
        if (method !== 'POST' || request.postDataJSON()?.message !== question) return route.abort();
        intercepted++;
        if (intercepted === 1) return route.fulfill({ status: 503, body: 'Simulated request failure' });

        const events = [
          { type: 'session', conversation_id: '00000000-0000-4000-8000-000000000001' },
          { type: 'section', section_id: 'retry-section', expected_components: 1 },
          {
            type: 'component', section_id: 'retry-section', kind: 'prose', status: 'ok',
            atom: { atom_id: 'retry-reply', kind: 'prose', data: { markdown: reply } },
          },
          { type: 'done' },
        ];
        return route.fulfill({
          contentType: 'text/event-stream',
          body: events.map(event => `data: ${JSON.stringify(event)}\n\n`).join(''),
        });
      }

      const guestAuth = url.hostname === 'identitytoolkit.googleapis.com'
        && /^\/v1\/accounts:(signUp|lookup)$/.test(url.pathname);
      if (['GET', 'HEAD', 'OPTIONS'].includes(method) || guestAuth) return route.continue();
      return route.abort();
    });

    const page = await context.newPage();
    await openLiveChat(page);
    const chat = new Chat(page);
    await chat.input.fill(question);
    await chat.sendButton.click();
    await expect(chat.failure).toBeVisible();
    await chat.closeToast.click();
    await expect(chat.input).toBeEditable();

    const recovered = await chat.submitAndCapture(question);
    expect(recovered.answerText).toContain(reply);
    await expect(chat.failure).toBeHidden();
    expect(intercepted).toBe(2);
  } finally {
    await context.close();
  }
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
  const { answerText } = await chat.submitAndCapture(question);
  return answerText.split('\n')[0];
}
