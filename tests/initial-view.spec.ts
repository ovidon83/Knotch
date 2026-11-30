import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator } from '@playwright/test';
import { openACE } from './support/fixtures';
import { chat } from './support/zillow';

test.beforeEach(openACE);

test('Guest can see the rental solutions and enter a chat message', { tag: '@happy' }, async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Rental property solutions for every portfolio size' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'See how Rentals Network can help you most' })).toBeVisible();
  const input = page.getByRole('textbox', { name: chat.input, exact: true });
  await expect(input).toBeVisible();
  await expect(input).toBeEditable();
});

test('Guest can start a rental listing from the hero', { tag: '@happy' }, async ({ page }) => {
  const hero = page.locator('#section-landing_page__hero');
  const link = hero.getByRole('link', { name: /^Post your first listing free\b/ });
  await expectHandoff(link, 'https://www.zillow.com/rental-manager/post-a-listing/');
});

test('Guest can reach Contact sales from the hero', { tag: '@happy' }, async ({ page }) => {
  const hero = page.locator('#section-landing_page__hero');
  const link = hero.getByRole('link', { name: /^Contact sales\b/ });
  await expectHandoff(link, 'https://www.zillow.com/rentals-network/contact-sales/');
});

test('Guest can expand and collapse the pricing FAQ', { tag: '@general' }, async ({ page }) => {
  const name = 'Does it cost money to list a rental?';
  const question = page.getByRole('button', { name, exact: true });
  const answer = page.getByRole('region', { name, exact: true });

  await question.click();
  await expect(answer.getByText(/posting on Zillow Rental Manager is free to start/i)).toBeVisible();

  await question.click();
  await expect(question).toHaveAttribute('aria-expanded', 'false');
  await expect(answer).toBeHidden();
});

test('Guest cannot send an empty chat message', { tag: '@general' }, async ({ page }) => {
  await expect(page.getByRole('textbox', { name: chat.input, exact: true })).toHaveValue('');
  await expect(page.getByRole('button', { name: chat.send, exact: true })).toBeDisabled();
});

test('Initial ACE view is scanned for accessibility findings', { tag: '@general' }, async ({ page }, info) => {
  await expect(page.getByRole('heading', { name: 'Frequently asked questions', exact: true })).toBeVisible();
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  await info.attach('axe-results', { body: JSON.stringify(result), contentType: 'application/json' });
  expect(result.passes.length, 'The scan evaluated the rendered page').toBeGreaterThan(0);
  for (const violation of result.violations) {
    info.annotations.push({ type: 'accessibility', description: violation.id });
  }
});

async function expectHandoff(link: Locator, destination: string) {
  await expect(link).toHaveAttribute('href', destination);
  const context = link.page().context();
  await context.route(destination, route => route.fulfill({ status: 204 }));
  const request = context.waitForEvent('request', {
    predicate: request => request.isNavigationRequest() && request.url() === destination,
    timeout: 8_000,
  });
  await Promise.all([request, link.click()]);
}
