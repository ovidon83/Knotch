import { devices, expect, type Page } from '@playwright/test';
import { aceUrl } from './zillow';

export const mobileDevice = devices['Pixel 7'];

export async function openACE({ page }: { page: Page }) {
  await page.goto(aceUrl, { waitUntil: 'domcontentloaded' });
}

export async function openLiveChat({ page }: { page: Page }) {
  let guestReady = false;
  page.on('response', response => {
    const url = new URL(response.url());
    if (url.origin === 'https://identitytoolkit.googleapis.com' && url.pathname === '/v1/accounts:lookup' && response.ok()) {
      guestReady = true;
    }
  });
  await openACE({ page });
  await expect.poll(() => guestReady, { message: 'ACE initializes a guest session', timeout: 15_000 }).toBe(true);
}
