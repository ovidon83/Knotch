import { devices, type Page } from '@playwright/test';
import { aceUrl } from './zillow';

export const mobileDevice = devices['Pixel 7'];

export async function openACE({ page }: { page: Page }) {
  await page.goto(aceUrl, { waitUntil: 'domcontentloaded' });
}
