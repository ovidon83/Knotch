import { expect, test } from '@playwright/test';
import { Chat } from './pages/chat';
import { RoleView } from './pages/role-view';
import { mobileDevice, openACE } from './support/setup';
import { roles } from './support/zillow';

const { landlord, propertyManager, multifamily } = roles;

test('Each role opens its own view from the initial picker', { tag: '@happy' }, async ({ browser }) => {
  for (const role of Object.values(roles)) {
    const page = await browser.newPage();
    try {
      await openACE(page);
      const view = new RoleView(page);
      await view.option(role.option).click();
      await expect(view.heading(role.heading)).toBeVisible();
    } finally {
      await page.close();
    }
  }
});

test('Change switches roles and chat stays editable', { tag: '@critical' }, async ({ page }) => {
  await openACE(page);
  const view = new RoleView(page);
  const chat = new Chat(page);
  await view.option(landlord.option).click();

  for (const role of [propertyManager, multifamily]) {
    await view.change.click();
    await view.option(role.option).click();
    await expect(view.heading(role.heading)).toBeVisible();
    await expect(chat.input).toBeEditable();
  }
});

test('Each role shows the expected recommendation and primary link', { tag: '@critical' }, async ({ page }) => {
  await openACE(page);
  const view = new RoleView(page);

  for (const [index, role] of Object.values(roles).entries()) {
    if (index > 0) await view.change.click();
    await view.option(role.option).click();
    await expect(view.heading(role.recommendation)).toBeVisible();
    await expect(view.primaryLink(role.action)).toHaveAttribute('href', role.destination);
  }
});

test('Returning to an earlier role replaces the previous recommendation', { tag: '@general' }, async ({ page }) => {
  await openACE(page);
  const view = new RoleView(page);
  await view.option(landlord.option).click();
  await view.change.click();
  await view.option(multifamily.option).click();
  const multifamilyRecommendation = view.heading(multifamily.recommendation);
  await expect(multifamilyRecommendation).toBeVisible();

  await view.change.click();
  await view.option(landlord.option).click();

  await expect(view.heading(landlord.recommendation)).toBeVisible();
  await expect(multifamilyRecommendation).toBeHidden();
});

test('A visitor can choose a role with the keyboard', { tag: '@general' }, async ({ page }) => {
  await openACE(page);
  const view = new RoleView(page);
  const option = view.option(landlord.option);
  await option.focus();
  await expect(option).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(view.heading(landlord.heading)).toBeVisible();
});

test('A role recommendation and its primary action are reachable on mobile', { tag: ['@general', '@mobile'] }, async ({ browser }) => {
  const page = await browser.newPage(mobileDevice);
  try {
    await openACE(page);
    const view = new RoleView(page);
    await view.option(landlord.option).tap();
    await expect(view.heading(landlord.recommendation)).toBeVisible();

    const action = view.primaryLink(landlord.action);
    await action.scrollIntoViewIfNeeded();
    await expect(action).toBeInViewport();
  } finally {
    await page.close();
  }
});
