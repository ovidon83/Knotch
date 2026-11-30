import { expect, test, type Page } from '@playwright/test';
import { openACE } from './support/fixtures';
import { chat, listingUrl, salesUrl } from './support/zillow';

const landlord = /individual landlord/i;
const propertyManager = /property manager or large management company/i;
const multifamily = /multifamily or apartment operator/i;

test.beforeEach(openACE);

test('Guest can switch through all three roles', { tag: '@critical' }, async ({ page }) => {
  const hero = page.locator('#section-landing_page__hero');
  const change = page.getByRole('button', { name: 'Change', exact: true });

  await selectRole(page, landlord);
  await expect(hero.getByRole('heading', { name: /^Find your next renter/ }), 'Landlord view opens').toBeVisible();

  await change.click();
  await selectRole(page, propertyManager);
  await expect(hero.getByRole('heading', { name: /^Single-family advertising built to fill vacancies/ }),
    'Property manager view opens').toBeVisible();

  await change.click();
  await selectRole(page, multifamily);
  await expect(hero.getByRole('heading', { name: /^Fill units at scale/ }), 'Multifamily view opens').toBeVisible();
  await expect(page.getByRole('textbox', { name: chat.input, exact: true })).toBeEditable();
});

test('Each role shows the correct recommendation and primary action', { tag: '@critical' }, async ({ page }) => {
  const change = page.getByRole('button', { name: 'Change', exact: true });

  await selectRole(page, landlord);
  await expectRecommendation(page, 'Zillow Rental Manager', /^Start my free listing\b/, listingUrl);

  await change.click();
  await selectRole(page, propertyManager);
  await expectRecommendation(page, 'Single Family Advertising', /^Contact sales\b/, salesUrl);

  await change.click();
  await selectRole(page, multifamily);
  await expectRecommendation(page, 'Multifamily Advertising', /^Contact sales\b/, salesUrl);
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
