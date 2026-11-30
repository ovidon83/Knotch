import { appendFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect } from '@playwright/test';
import { submitAndCapture } from '../tests/support/chat';
import { aceUrl, chat } from '../tests/support/zillow';

type Case = { id: string; turns: string[]; trials: number };
const run = process.env.ACE_EVAL_RUN_DIR;
const cases: Case[] = JSON.parse(readFileSync(run ? join(run, 'cases.json') : join(__dirname, 'cases.json'), 'utf8'));

for (const scenario of cases) {
  for (let trial = 1; trial <= scenario.trials; trial++) {
    const attempt = `${scenario.id} attempt ${trial}`;
    const isChatSmoke = scenario.id === 'E17';
    const name = isChatSmoke ? `${attempt}: Guest sends a message and gets a reply without an error` : attempt;
    test(name, { tag: isChatSmoke ? ['@happy', '@live'] : '@live' }, async ({ page }) => {
      test.skip(!run || !!process.env.CI || process.env.ACE_APPROVED_CHAT_RUN !== '1',
        'Use the local interactive eval:capture command.');
      if (!run) throw new Error('Missing eval run directory');

      const record = (file: string, value: object) =>
        appendFileSync(join(run, file), `${JSON.stringify(value)}\n`);
      const turns: Awaited<ReturnType<typeof submitAndCapture>>[] = [];
      let sessionStarted = false;
      try {
        const response = await page.goto(aceUrl, { waitUntil: 'domcontentloaded' });
        expect(response?.ok(), `ACE navigation returned HTTP ${response?.status() ?? 'unknown'}`).toBe(true);
        await expect(page.getByRole('textbox', { name: chat.input, exact: true })).toBeEditable();
        record('sessions.jsonl', { id: scenario.id, trial, at: new Date().toISOString() });
        sessionStarted = true;
        for (const [index, prompt] of scenario.turns.entries()) {
          record('submissions.jsonl', { id: scenario.id, trial, turn: index + 1, at: new Date().toISOString() });
          const turn = await submitAndCapture(page, prompt);
          const screenshot = `${scenario.id}-${trial}-${index + 1}.png`;
          turns.push(turn);
          await page.screenshot({ path: join(run, screenshot), timeout: 5_000 }).catch(() => {
            console.warn(`Screenshot unavailable for ${screenshot}. Review the available transcript.`);
          });
        }
        record('captures.jsonl', { id: scenario.id, trial, status: 'captured', turns });
      } catch (error) {
        record('captures.jsonl', {
          id: scenario.id, trial, turns, status: sessionStarted ? 'error' : 'blocked',
          error: error instanceof Error ? error.message : String(error),
        });
        throw error;
      }
    });
  }
}
