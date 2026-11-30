const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const root = join(__dirname, '..');
const path = join(root, 'SUBMISSION.md');
const cases = JSON.parse(readFileSync(join(root, 'evals', 'cases.json'), 'utf8'));
const document = readFileSync(path, 'utf8');
const start = '<!-- golden-set:start -->';
const end = '<!-- golden-set:end -->';
const section = new RegExp(`${start}[\\s\\S]*?${end}`);
if (!section.test(document)) throw new Error('Golden set markers are missing.');
const cell = value => value.replaceAll('|', '\\|');
const rows = cases.map(scenario => {
  const title = `${scenario.id} · ${scenario.category}${scenario.critical ? ' ★' : ''}`;
  const prompts = scenario.turns.map((prompt, index) =>
    scenario.turns.length > 1 ? `${index + 1}. ${prompt}` : prompt).join(' / ');
  const method = scenario.checks.map(check => check.label).join(' + ') +
    (scenario.review ? ' + rubric review' : '');
  return `| ${[title, prompts, scenario.expected, method].map(cell).join(' | ')} |`;
});
const table = [
  start, '', '★ Critical case.',
  '', '| Case | Prompt(s) | Expected behavior | Scoring method |', '|---|---|---|---|',
  ...rows, '', end,
].join('\n');
writeFileSync(path, document.replace(section, () => table));
