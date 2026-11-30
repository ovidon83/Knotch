import { test as base, expect, type FrameLocator, type Page } from '@playwright/test';
import { zillow, type ClientProfile } from './zillow';

export const test = base.extend<{ client: ClientProfile; aceFrame: FrameLocator }>({
  client: async ({}, use, info) => {
    const project = info.project.name;
    if (project === 'preview' || project.startsWith('staging')) {
      const variable = project === 'preview' ? 'ACE_PREVIEW_URL' : 'ACE_STAGING_URL';
      const configured = process.env[variable];
      if (!configured) throw new Error(`Set ${variable} to the approved test host page.`);
      const url = new URL(configured);
      const publicHosts = ['www.zillow.com', 'zillow.com', 'zillow.queen.knotch.com'];
      if (url.protocol !== 'https:' || publicHosts.includes(url.hostname)) {
        // Production hostnames require their explicit live project.
        throw new Error('Use an approved HTTPS test host distinct from the public exercise URL.');
      }
      await use({ ...zillow, url: url.href });
    } else {
      await use(zillow);
    }
  },
  aceFrame: async ({ page, client }, use) => {
    await use(page.getByTitle(client.iframeTitle, { exact: true }).contentFrame());
  },
});

export async function openSolutionsPage({ page, client }: { page: Page; client: ClientProfile }) {
  const response = await page.goto(client.url, { waitUntil: 'domcontentloaded' });
  expect(response?.ok(), `Host navigation returned HTTP ${response?.status() ?? 'unknown'}`).toBe(true);
}

export { expect } from '@playwright/test';
