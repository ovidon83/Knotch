import AxeBuilder from '@axe-core/playwright';
import { test, expect, openSolutionsPage } from './support/fixtures';
import { zillow } from './support/zillow';

test.beforeEach('Open the Zillow Solutions page', openSolutionsPage);

test('ACE loads inside the Zillow host', { tag: '@happy' }, async ({ aceFrame, client }) => {
  await expect(aceFrame.owner(), 'ACE iframe is visible on the Zillow host').toBeVisible();
  await expect(aceFrame.getByRole('heading', { name: client.heading, exact: true })).toBeVisible();
});

for (const action of zillow.actions) {
  test(`Guest can start the ${action.name} handoff`, { tag: '@happy' }, async ({ context, aceFrame, client }) => {
    const hero = aceFrame.locator(`[id="${client.heroId}"]`);
    const link = hero.getByRole('link', { name: action.name });
    await expect(link).toHaveAttribute('href', action.destination);
    await context.route(action.destination, route => route.fulfill({ status: 204 }));

    const navigation = context.waitForEvent('request', {
      predicate: request => request.isNavigationRequest() && request.url() === action.destination,
      timeout: 8_000,
    });
    await Promise.all([navigation, link.click()]);
  });
}

test('An empty chat message cannot be sent', { tag: '@critical' }, async ({ aceFrame, client }) => {
  const input = aceFrame.getByRole('textbox', { name: client.chat.input, exact: true });
  await expect(input).toBeEditable();
  await expect(input).toHaveValue('');
  await expect(aceFrame.getByRole('button', { name: client.chat.send, exact: true })).toBeDisabled();
});

test('Guest can expand and collapse the pricing answer', { tag: '@general' }, async ({ aceFrame, client }) => {
  const question = aceFrame.getByRole('button', { name: client.faq.question, exact: true });
  await expect(question).toHaveAttribute('aria-expanded', 'false');

  await question.click();
  await expect(question).toHaveAttribute('aria-expanded', 'true');
  const panel = aceFrame.getByRole('region', { name: client.faq.question, exact: true });
  await expect(panel.getByText(client.faq.answer)).toBeVisible();

  await question.click();
  await expect(question).toHaveAttribute('aria-expanded', 'false');
  // The collapsed answer is clipped by its panel. Check the panel rather than the text node.
  await expect(panel).toBeHidden();
});

test('initial view accessibility scan', { tag: '@general' }, async ({ page, client, aceFrame }, info) => {
  await aceFrame.getByRole('heading', { name: client.faq.heading, exact: true }).waitFor({ state: 'visible' });
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  await info.attach('axe-results', { body: JSON.stringify(result), contentType: 'application/json' });
  const frameSelectors = [...new Set([...result.passes, ...result.violations, ...result.incomplete]
    .flatMap(rule => rule.nodes)
    .filter(node => node.target.length > 1)
    .map(node => node.target[0])
    .filter((selector): selector is string => typeof selector === 'string'))];
  const frameWasScanned = await page.evaluate(({ selectors, title }) =>
    selectors.some(selector => document.querySelector(selector)?.getAttribute('title') === title),
  { selectors: frameSelectors, title: client.iframeTitle });
  expect(frameWasScanned, 'axe results should include nodes inside an iframe').toBe(true);
  if (result.violations.length) {
    info.annotations.push({ type: 'a11y-findings', description: result.violations.map(rule => rule.id).join(', ') });
  }
});
