import { expect, test } from '@playwright/test';
import { mobileDevice, openACE } from './support/fixtures';
import { chat } from './support/zillow';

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
