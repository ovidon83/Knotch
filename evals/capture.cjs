const { createInterface } = require('node:readline/promises');
const { createHash } = require('node:crypto');
const { copyFileSync, existsSync, readFileSync, mkdirSync, writeFileSync } = require('node:fs');
const { spawnSync } = require('node:child_process');
const { dirname, join, resolve } = require('node:path');

const smokeId = 'E17';

function readSavedSmoke(folder, expected) {
  const cases = JSON.parse(readFileSync(join(folder, 'cases.json'), 'utf8'));
  const smokeCase = cases.find(item => item.id === expected.id);
  const records = readFileSync(join(folder, 'captures.jsonl'), 'utf8')
    .trim().split('\n').map(line => JSON.parse(line));
  const results = records.filter(item => item.id === expected.id && item.trial === 1);
  if (cases.length !== 1 || smokeCase?.trials !== 1 ||
      JSON.stringify(smokeCase.turns) !== JSON.stringify(expected.turns) || results.length !== 1) {
    throw new Error('Choose the run folder from test:chat for the current E17 prompt.');
  }
  return results[0];
}

async function main() {
  const [selection, smokeFolder, ...extra] = process.argv.slice(2);
  const cases = JSON.parse(readFileSync(join(__dirname, 'cases.json'), 'utf8'));
  const smoke = selection === '--chat-smoke';
  const full = selection === '--reuse-smoke';
  const savedFolder = full && smokeFolder ? resolve(smokeFolder) : undefined;
  if (selection === smokeId) {
    throw new Error('E17 is captured by npm run test:chat. Use eval:score on the saved run folder.');
  }
  if (extra.length || (full ? !savedFolder : smokeFolder) ||
      (!smoke && !full && !cases.some(item => item.id === selection))) {
    throw new Error('Pass a case ID (for example E01), or --reuse-smoke <run folder> for the full golden set.');
  }

  const smokeCase = cases.find(item => item.id === smokeId);
  const savedSmoke = savedFolder ? readSavedSmoke(savedFolder, smokeCase) : undefined;
  const selected = full ? cases : cases.filter(item => item.id === (smoke ? smokeId : selection));
  const toCapture = full ? selected.filter(item => item.id !== smokeId) : selected;
  const sessions = toCapture.reduce((count, item) => count + item.trials, 0);
  const submissions = toCapture.reduce((count, item) => count + item.trials * item.turns.length, 0);
  if (process.env.CI || !process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error('Live capture requires explicit approval in a local terminal.');
  }
  const remaining = Number(process.env.ACE_LIVE_SESSIONS_REMAINING);
  if (!Number.isInteger(remaining) || remaining < submissions || remaining > 50) {
    throw new Error(`Set ACE_LIVE_SESSIONS_REMAINING to the actual remaining budget (need ${submissions} of 50).`);
  }

  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  let approval;
  try {
    approval = await terminal.question(`Run ${sessions} browser sessions with up to ${submissions} new prompt submissions on direct Zillow ACE? Type yes to approve: `);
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
  if (savedSmoke) {
    writeFileSync(join(run, 'captures.jsonl'), `${JSON.stringify(savedSmoke)}\n`);
    const screenshot = `${smokeId}-1-1.png`;
    const savedScreenshot = join(savedFolder, screenshot);
    if (existsSync(savedScreenshot)) copyFileSync(savedScreenshot, join(run, screenshot));
  }
  writeFileSync(join(run, 'run.json'), JSON.stringify({
    target: 'Direct Zillow ACE guest UI',
    startedAt: new Date().toISOString(),
    plannedSessions: sessions,
    maxSubmissions: submissions,
    reusedSmokeRun: savedFolder,
    datasetSha256: createHash('sha256').update(snapshot).digest('hex'),
  }, null, 2));
  console.log(`Run folder: ${run}`);

  const cli = join(dirname(require.resolve('@playwright/test/package.json')), 'cli.js');
  const args = smoke
    ? ['--config', join(__dirname, '..', 'playwright.config.ts'), 'tests/initial-view.spec.ts',
      '--grep', 'Guest sends a first chat message', '--output', join(run, 'traces')]
    : ['--config', join(__dirname, 'playwright.config.ts')];
  const result = spawnSync(process.execPath, [cli, 'test', ...args], {
    stdio: 'inherit',
    env: { ...process.env, ACE_APPROVED_CHAT_RUN: '1', ACE_EVAL_RUN_DIR: run, ACE_CHAT_SMOKE: smoke ? '1' : '0' },
  });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
