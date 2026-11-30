import { devices, type Page } from '@playwright/test';
import { aceUrl } from './zillow';

export const mobileDevice = devices['Pixel 7'];

export function openACE(page: Page) {
  return page.goto(aceUrl, { waitUntil: 'domcontentloaded' });
}

export async function openLiveChat(page: Page) {
  // Send can become enabled before ACE finishes setting up the guest session.
  const [, navigation] = await Promise.all([
    page.waitForResponse(response => {
      const url = new URL(response.url());
      return url.hostname === 'identitytoolkit.googleapis.com'
        && url.pathname === '/v1/accounts:lookup'
        && response.ok();
    }),
    openACE(page),
  ]);
  return navigation;
}
