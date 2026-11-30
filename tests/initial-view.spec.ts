import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { openACE } from './support/fixtures';
import { chat, listingUrl, salesUrl } from './support/zillow';

test.beforeEach(openACE);

test('Rental Solutions loads with the role picker', { tag: '@happy' }, async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Rental property solutions for every portfolio size' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'See how Rentals Network can help you most' })).toBeVisible();
});

test('Primary hero actions are visible and link to the expected destinations', { tag: '@happy' }, async ({ page }) => {
  const { listing, sales } = primaryActions(page);

  await test.step('Post your first listing free', async () => {
    await expect(listing).toBeVisible();
    await expect(listing).toHaveAttribute('href', listingUrl);
  });
  await test.step('Contact sales', async () => {
    await expect(sales).toBeVisible();
    await expect(sales).toHaveAttribute('href', salesUrl);
  });
});

test('Typing a chat message enables Send', { tag: '@happy' }, async ({ page }) => {
  const message = 'How do I list a rental?';
  const input = page.getByRole('textbox', { name: chat.input, exact: true });
  await input.fill(message);
  await expect(input).toHaveValue(message);
  await expect(page.getByRole('button', { name: chat.send, exact: true })).toBeEnabled();
});

test('Primary hero actions start navigation to the expected destinations', { tag: '@critical' }, async ({ page }) => {
  const { listing, sales } = primaryActions(page);

  await test.step('Post your first listing free', () => expectHandoff(listing, listingUrl));
  await test.step('Contact sales', () => expectHandoff(sales, salesUrl));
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

function primaryActions(page: Page) {
  const hero = page.locator('#section-landing_page__hero');
  return {
    listing: hero.getByRole('link', { name: /^Post your first listing free\b/ }),
    sales: hero.getByRole('link', { name: /^Contact sales\b/ }),
  };
}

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
