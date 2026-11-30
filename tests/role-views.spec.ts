import type { FrameLocator } from '@playwright/test';
import { test, expect, openSolutionsPage } from './support/fixtures';
import type { ClientProfile, RoleView } from './support/zillow';

test.beforeEach('Open the Zillow Solutions page', openSolutionsPage);

async function selectRole(ace: FrameLocator, client: ClientProfile, role: RoleView) {
  const picker = ace.getByRole('group', { name: client.rolePicker, exact: true });
  await picker.getByRole('button', { name: role.option }).click();
}

async function expectRecommendation(ace: FrameLocator, client: ClientProfile, role: RoleView) {
  const hero = ace.locator(`[id="${client.heroId}"]`);
  await expect(hero.getByRole('heading', { name: role.recommendation, exact: true })).toBeVisible();
  await expect(hero.getByRole('link', { name: role.cta })).toHaveAttribute('href', role.destination);
}

test('An individual landlord gets Zillow Rental Manager', { tag: '@happy' }, async ({ aceFrame, client }) => {
  const role = client.roleViews.landlord;
  await selectRole(aceFrame, client, role);
  await expectRecommendation(aceFrame, client, role);
});

test('Switching roles replaces the listing recommendation with multifamily advertising', { tag: '@critical' }, async ({ aceFrame, client }) => {
  const { landlord, multifamily } = client.roleViews;
  await selectRole(aceFrame, client, landlord);
  await expectRecommendation(aceFrame, client, landlord);

  await aceFrame.getByRole('button', { name: 'Change', exact: true }).click();
  await selectRole(aceFrame, client, multifamily);
  await expectRecommendation(aceFrame, client, multifamily);

  const hero = aceFrame.locator(`[id="${client.heroId}"]`);
  await expect(hero.getByRole('link', { name: landlord.cta })).toBeHidden();
});

for (const [key, label] of [['propertyManager', 'A property manager'], ['multifamily', 'A multifamily operator']] as const) {
  test(`${label} gets the matching recommendation directly`, { tag: '@general' }, async ({ aceFrame, client }) => {
    const role = client.roleViews[key];
    await selectRole(aceFrame, client, role);
    await expectRecommendation(aceFrame, client, role);
  });
}
