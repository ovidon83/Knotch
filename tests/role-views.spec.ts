import { expect, test, type Page } from '@playwright/test';
import { mobileDevice, openACE } from './support/fixtures';
import { chat, heroSelector, rolePickerName, roles } from './support/zillow';

const { landlord, propertyManager, multifamily } = roles;

test('Each role opens its own view from the initial picker', { tag: '@happy' }, async ({ browser }) => {
  for (const role of Object.values(roles)) {
    const page = await browser.newPage();
    try {
      await openACE({ page });
      await roleOption(page, role.option).click();
      await expect(page.locator(heroSelector).getByRole('heading', { name: role.heading })).toBeVisible();
    } finally {
      await page.close();
    }
  }
});

test('Change switches roles and chat stays editable', { tag: '@critical' }, async ({ page }) => {
  await openACE({ page });
  const hero = page.locator(heroSelector);
  const change = page.getByRole('button', { name: 'Change', exact: true });
  await roleOption(page, landlord.option).click();

  for (const role of [propertyManager, multifamily]) {
    await change.click();
    await roleOption(page, role.option).click();
    await expect(hero.getByRole('heading', { name: role.heading })).toBeVisible();
    await expect(page.getByRole('textbox', { name: chat.input, exact: true })).toBeEditable();
  }
});

test('Each role shows the expected recommendation and primary link', { tag: '@critical' }, async ({ page }) => {
  await openACE({ page });
  const hero = page.locator(heroSelector);
  const change = page.getByRole('button', { name: 'Change', exact: true });

  for (const [index, role] of Object.values(roles).entries()) {
    if (index > 0) await change.click();
    await roleOption(page, role.option).click();
    await expect(hero.getByRole('heading', { name: role.recommendation, exact: true })).toBeVisible();
    await expect(hero.getByRole('link', { name: role.action })).toHaveAttribute('href', role.destination);
  }
});

test('Returning to an earlier role replaces the previous recommendation', { tag: '@general' }, async ({ page }) => {
  await openACE({ page });
  const hero = page.locator(heroSelector);
  const change = page.getByRole('button', { name: 'Change', exact: true });
  await roleOption(page, landlord.option).click();
  await change.click();
  await roleOption(page, multifamily.option).click();
  const multifamilyRecommendation = hero.getByRole('heading', { name: multifamily.recommendation, exact: true });
  await expect(multifamilyRecommendation).toBeVisible();

  await change.click();
  await roleOption(page, landlord.option).click();

  await expect(hero.getByRole('heading', { name: landlord.recommendation, exact: true })).toBeVisible();
  await expect(multifamilyRecommendation).toBeHidden();
});

test('A visitor can choose a role with the keyboard', { tag: '@general' }, async ({ page }) => {
  await openACE({ page });
  const option = roleOption(page, landlord.option);
  await option.focus();
  await expect(option).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page.locator(heroSelector).getByRole('heading', { name: landlord.heading })).toBeVisible();
});

test('A role recommendation and its primary action are reachable on mobile', { tag: ['@general', '@mobile'] }, async ({ browser }) => {
  const page = await browser.newPage(mobileDevice);
  try {
    await openACE({ page });
    await roleOption(page, landlord.option).tap();
    const hero = page.locator(heroSelector);
    await expect(hero.getByRole('heading', { name: landlord.recommendation, exact: true })).toBeVisible();

    const action = hero.getByRole('link', { name: landlord.action });
    await action.scrollIntoViewIfNeeded();
    await expect(action).toBeInViewport();
  } finally {
    await page.close();
  }
});

function roleOption(page: Page, name: RegExp) {
  return page.getByRole('group', { name: rolePickerName, exact: true }).getByRole('button', { name });
}
