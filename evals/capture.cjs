const { createInterface } = require('node:readline/promises');
const { createHash } = require('node:crypto');
const { readFileSync, mkdirSync, writeFileSync } = require('node:fs');
const { spawnSync } = require('node:child_process');
const { dirname, join } = require('node:path');

async function main() {
  const [requestedId, ...extra] = process.argv.slice(2);
  const cases = JSON.parse(readFileSync(join(__dirname, 'cases.json'), 'utf8'));
  const pilot = requestedId === '--pilot';
  if (extra.length || (requestedId && !pilot && !cases.some(item => item.id === requestedId))) {
    throw new Error('Pass --pilot or a case ID (for example E01), or omit it to run the whole set.');
  }
  if (process.env.CI || !process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error('Live capture requires explicit approval in a local terminal.');
  }
  const selected = pilot ? cases.filter(item => item.pilot)
    : requestedId ? cases.filter(item => item.id === requestedId) : cases;
  const sessions = selected.reduce((count, item) => count + item.trials, 0);
  const submissions = selected.reduce((count, item) => count + item.trials * item.turns.length, 0);
  const remaining = Number(process.env.ACE_LIVE_SESSIONS_REMAINING);
  if (!Number.isInteger(remaining) || remaining < submissions || remaining > 50) {
    throw new Error(`Set ACE_LIVE_SESSIONS_REMAINING to the actual remaining budget (need ${submissions} of 50).`);
  }

  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  let approval;
  try {
    approval = await terminal.question(`Run ${sessions} scenarios with up to ${submissions} prompt submissions on the direct Zillow ACE site? Type yes to approve: `);
  } finally {
    terminal.close();
  }
  if (approval?.trim() !== 'yes') {
    console.log('Cancelled.');
    return;
  }

  const run = join(__dirname, '..', 'eval-results', new Date().toISOString().replace(/[:.]/g, '-'));
  mkdirSync(run, { recursive: true });
  const snapshot = JSON.stringify(selected, null, 2);
  writeFileSync(join(run, 'cases.json'), `${snapshot}\n`);
  writeFileSync(join(run, 'run.json'), JSON.stringify({
    target: 'Direct Zillow ACE guest UI',
    startedAt: new Date().toISOString(),
    plannedSessions: sessions,
    maxSubmissions: submissions,
    datasetSha256: createHash('sha256').update(snapshot).digest('hex'),
  }, null, 2));
  console.log(`Run folder: ${run}`);

  const cli = join(dirname(require.resolve('@playwright/test/package.json')), 'cli.js');
  const result = spawnSync(process.execPath, [cli, 'test', '--config', join(__dirname, 'playwright.config.ts')], {
    stdio: 'inherit',
    env: { ...process.env, ACE_APPROVED_CHAT_RUN: '1', ACE_EVAL_RUN_DIR: run },
  });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
