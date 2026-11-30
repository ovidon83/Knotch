import { randomUUID } from 'node:crypto';
import { expect, type Page } from '@playwright/test';
import { openACE } from './fixtures';
import { aceUrl } from './zillow';

const aceOrigin = new URL(aceUrl).origin;
const identityOrigin = 'https://identitytoolkit.googleapis.com';
export const retryQuestion = 'Sample question to retry';
export const sourceUrl = 'https://www.zillow.com/rental-manager/';

export function fixtureReply(question: string) {
  return `Sample reply for: ${question}`;
}

export async function openControlledChat({ page }: { page: Page }) {
  const context = page.context();
  const conversationId = randomUUID();
  let guestReady = false;
  let shouldFail = true;

  context.on('response', response => {
    const url = new URL(response.url());
    if (url.origin === identityOrigin && url.pathname === '/v1/accounts:lookup' && response.ok()) {
      guestReady = true;
    }
  });

  await context.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();

    if (url.origin === aceOrigin && url.pathname.startsWith('/api/agent/chat/')) {
      if (method !== 'POST') return route.abort();
      const question: unknown = request.postDataJSON()?.message;
      if (typeof question !== 'string') return route.abort();

      if (question === retryQuestion && shouldFail) {
        shouldFail = false;
        return route.fulfill({ status: 503, body: 'Sample service failure' });
      }

      const sectionId = randomUUID();
      const events = [
        { type: 'session', conversation_id: conversationId },
        { type: 'section', section_id: sectionId, expected_components: 1 },
        {
          type: 'component', section_id: sectionId, kind: 'prose', status: 'ok',
          atom: {
            atom_id: randomUUID(), kind: 'prose',
            data: { markdown: `${fixtureReply(question)}\n\n[Sample source](${sourceUrl})` },
          },
        },
        { type: 'done' },
      ];
      return route.fulfill({
        contentType: 'text/event-stream',
        body: events.map(event => `data: ${JSON.stringify(event)}\n\n`).join(''),
      });
    }

    // Allow the site's normal guest bootstrap. Block other writes in fixture tests.
    const guestAuth = url.origin === identityOrigin && /^\/v1\/accounts:(signUp|lookup)$/.test(url.pathname);
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS' || guestAuth) return route.continue();
    return route.abort();
  });

  await openACE({ page });
  await expect.poll(() => guestReady, { message: 'ACE initializes a guest session', timeout: 10_000 }).toBe(true);
}
