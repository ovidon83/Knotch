import { appendFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, type Page } from '@playwright/test';
import { submitAndCapture } from '../tests/support/chat';
import { aceUrl, chat } from '../tests/support/zillow';

type CaptureCase = { id: string; turns: string[]; trials: number };

export const chatSmokeId = 'E17';
export const approvedRun = !process.env.CI && process.env.ACE_APPROVED_CHAT_RUN === '1'
  ? process.env.ACE_EVAL_RUN_DIR
  : undefined;

export function loadCaptureCases(run?: string): CaptureCase[] {
  return JSON.parse(readFileSync(join(run ?? __dirname, 'cases.json'), 'utf8'));
}

export async function captureCase(page: Page, scenario: CaptureCase, trial: number, run: string) {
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
}
