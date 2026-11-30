import { devices, type Page } from '@playwright/test';
import { aceUrl } from './zillow';

export const mobileDevice = devices['Pixel 7'];

export function openACE(page: Page) {
  return page.goto(aceUrl, { waitUntil: 'domcontentloaded' });
}
