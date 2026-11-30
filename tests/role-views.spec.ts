import { expect, test, type Page } from '@playwright/test';
import { openACE } from './support/fixtures';
import { chat } from './support/zillow';

const listing = 'https://www.zillow.com/rental-manager/post-a-listing/';
const sales = 'https://www.zillow.com/rentals-network/contact-sales/';

test.beforeEach(openACE);

test('An individual landlord gets Zillow Rental Manager', { tag: '@happy' }, async ({ page }) => {
  await selectRole(page, /individual landlord/i);
  await expectRecommendation(page, 'Zillow Rental Manager', /^Start my free listing\b/, listing);
});

test('A property manager gets Single Family Advertising', { tag: '@critical' }, async ({ page }) => {
  await selectRole(page, /property manager or large management company/i);
  await expectRecommendation(page, 'Single Family Advertising', /^Contact sales\b/, sales);
});

test('Changing to multifamily replaces the recommendation and keeps chat available', { tag: '@critical' }, async ({ page }) => {
  await selectRole(page, /individual landlord/i);
  const hero = page.locator('#section-landing_page__hero');
  const listingAction = hero.getByRole('link', { name: /^Start my free listing\b/ });
  await expect(listingAction).toBeVisible();

  await page.getByRole('button', { name: 'Change', exact: true }).click();
  await selectRole(page, /multifamily or apartment operator/i);

  await expectRecommendation(page, 'Multifamily Advertising', /^Contact sales\b/, sales);
  await expect(listingAction).toBeHidden();
  await expect(page.getByRole('textbox', { name: chat.input, exact: true })).toBeEditable();
});

async function selectRole(page: Page, name: RegExp) {
  const picker = page.getByRole('group', { name: 'See how Rentals Network can help you most', exact: true });
  await picker.getByRole('button', { name }).click();
}

async function expectRecommendation(page: Page, product: string, action: RegExp, destination: string) {
  const hero = page.locator('#section-landing_page__hero');
  await expect(hero.getByRole('heading', { name: product, exact: true })).toBeVisible();
  await expect(hero.getByRole('link', { name: action })).toHaveAttribute('href', destination);
}
