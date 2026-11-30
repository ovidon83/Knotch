import { defineConfig, devices } from '@playwright/test';

const target = process.env.ACE_TEST_TARGET;
const happy = /@happy(?:\s|$)/;
const happyAndCritical = /@(?:happy|critical)(?:\s|$)/;
const full = /@(?:happy|critical|general)(?:\s|$)/;

const projects = [
  { name: 'zillow-readonly', enabled: !target || target === 'zillow-readonly', grep: happy },
  { name: 'preview', enabled: target === 'premerge', grep: happyAndCritical },
  {
    name: 'staging',
    enabled: target === 'staging' || target === 'nightly',
    grep: target === 'nightly' ? full : happyAndCritical,
  },
  {
    name: 'staging-mobile',
    enabled: target === 'nightly',
    grep: full,
    use: { ...devices['Pixel 7'] },
  },
];

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 8_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { ...devices['Desktop Chrome'], trace: 'retain-on-failure', navigationTimeout: 20_000, serviceWorkers: 'block' },
  metadata: { client: 'Zillow' },
  projects: projects.filter(project => project.enabled).map(({ enabled, ...project }) => project),
});
