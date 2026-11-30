const { existsSync, mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join, resolve } = require('node:path');
const { spawnSync } = require('node:child_process');

function main() {
  const [folder, ...extra] = process.argv.slice(2);
  if (!folder || extra.length) throw new Error('Pass a run folder. Usage: npm run eval:score -- eval-results/<run>');
  const run = resolve(folder);
  const read = name => JSON.parse(readFileSync(join(run, name), 'utf8'));
  const cases = read('cases.json');
  const capturesPath = join(run, 'captures.jsonl');
  const captures = existsSync(capturesPath)
    ? readFileSync(capturesPath, 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line))
    : [];
  const reviews = existsSync(join(run, 'review.json')) ? read('review.json') : {};
  const captureByKey = new Map(captures.map(capture => [`${capture.id}:${capture.trial}`, capture]));
  const tests = [];
  for (const scenario of cases) {
    for (let trial = 1; trial <= scenario.trials; trial++) {
      const key = `${scenario.id}:${trial}`;
      const review = reviews[key];
      if (review && (typeof review.pass !== 'boolean' || typeof review.note !== 'string' || !review.note.trim())) {
        throw new Error(`Review ${key} needs a boolean pass and a short note.`);
      }
      tests.push({
        description: `${key} · ${scenario.category}`,
        metadata: {
          priority: scenario.critical ? 'Critical' : 'Standard',
          pilot: scenario.pilot ? 'Yes' : 'No',
        },
        vars: { capture: JSON.stringify({ scenario, capture: captureByKey.get(key), review }) },
        assert: [{ type: 'javascript', value: `file://${join(__dirname, 'grade.cjs')}` }],
      });
    }
  }
  const scoring = join(run, 'scores', new Date().toISOString().replace(/[:.]/g, '-'));
  mkdirSync(scoring, { recursive: true });
  const testsPath = join(scoring, 'promptfoo-cases.json');
  writeFileSync(testsPath, JSON.stringify(tests, null, 2));
  const resultsPath = join(scoring, 'scores.json');
  const cli = join(__dirname, '..', 'node_modules', 'promptfoo', 'dist', 'src', 'entrypoint.js');
  const result = spawnSync(process.execPath, [
    cli, 'eval', '--config', join(__dirname, 'promptfooconfig.yaml'), '--tests', testsPath,
    '--output', resultsPath, '--no-share', '--no-cache', '--no-table', '--max-concurrency', '1',
  ], {
    stdio: 'inherit',
    env: {
      ...process.env, PROMPTFOO_DISABLE_TELEMETRY: '1', PROMPTFOO_DISABLE_UPDATE: '1',
      PROMPTFOO_CONFIG_DIR: join(__dirname, '..', '.promptfoo'),
    },
  });
  if (result.error) throw result.error;
  if (!existsSync(resultsPath)) throw new Error('Promptfoo did not produce a results file.');
  const rows = JSON.parse(readFileSync(resultsPath, 'utf8')).results.results;
  if (rows.length !== tests.length) throw new Error('Promptfoo did not score every requested trial.');

  const cell = value => String(value).replaceAll('|', '\\|').replace(/\s+/g, ' ').trim();
  const lines = ['# ACE eval run', '', '| Case:trial | Score | Verdict and reason |', '|---|---:|---|'];
  const passedByCase = new Map(cases.map(scenario => [scenario.id, 0]));
  for (const row of rows) {
    const grade = row.gradingResult?.componentResults?.[0] ?? row.gradingResult;
    if (!grade?.reason) throw new Error(`Promptfoo did not return a grading reason for ${row.testCase.description}.`);
    const [id] = row.testCase.description.split(':');
    if (grade.pass) passedByCase.set(id, passedByCase.get(id) + 1);
    lines.push(`| ${cell(row.testCase.description)} | ${row.score.toFixed(2)} | ${cell(grade.reason)} |`);
  }
  const passed = cases.filter(scenario => passedByCase.get(scenario.id) === scenario.trials);
  lines.push('', `Complete case passes: ${passed.length}/${cases.length}. All trials must pass for a case to count.`);
  writeFileSync(join(scoring, 'report.md'), `${lines.join('\n')}\n`);
  console.log(`Report: ${join(scoring, 'report.md')}`);
  process.exitCode = result.status ?? 1;
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
