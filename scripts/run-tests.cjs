const { join, dirname } = require('node:path');
const { spawnSync } = require('node:child_process');

const [target, ...args] = process.argv.slice(2);
const selections = {
  'zillow-readonly': ['--project=zillow-readonly'],
  premerge: ['--project=preview'],
  staging: ['--project=staging'],
  nightly: ['--project=staging', '--project=staging-mobile'],
};

if (!Object.hasOwn(selections, target)) throw new Error('Unknown test target.');
async function run() {
  const env = { ...process.env, ACE_TEST_TARGET: target };
  const cli = join(dirname(require.resolve('@playwright/test/package.json')), 'cli.js');
  const result = spawnSync(process.execPath, [cli, 'test', ...selections[target], ...args], {
    env,
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}

run().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
