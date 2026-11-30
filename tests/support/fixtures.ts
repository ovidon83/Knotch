import type { Page } from '@playwright/test';
import { aceUrl } from './zillow';

export async function openACE({ page }: { page: Page }) {
  await page.goto(aceUrl, { waitUntil: 'domcontentloaded' });
}
