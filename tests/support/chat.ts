import { expect, type Locator, type Page } from '@playwright/test';
import { chat } from './zillow';

export async function submitAndCapture(page: Page, prompt: string) {
  const input = page.getByRole('textbox', { name: chat.input, exact: true });
  const send = page.getByRole('button', { name: chat.send, exact: true });
  const question = page.getByRole('heading', { name: prompt, exact: true });

  await expect(question).toBeHidden();
  await input.fill(prompt);
  await expect(send).toBeEnabled();

  const started = performance.now();
  await send.click();
  await expect(question).toBeVisible({ timeout: 40_000 });

  // The observed result view presents the submitted question as a heading.
  // Capture the first visible result for this question. Content quality is scored separately.
  let answerText = '';
  await expect.poll(async () => {
    answerText = await readVisibleReply(question);
    return answerText.trim();
  }, { timeout: 10_000, message: 'Visible answer content follows the submitted question' }).not.toBe('');
  expect(answerText, 'ACE returns a reply rather than a technical error')
    .not.toMatch(/^(?:error(?:[:.!]|$)|something went wrong\b|an (?:unexpected )?error occurred\b|failed to (?:load|generate)\b)/i);
  return { prompt, answerText, elapsedMs: Math.round(performance.now() - started) };
}

export async function readVisibleReply(question: Locator) {
  return question.evaluate(node => {
    const answerText = (start: Element | null): string => {
      const parts: string[] = [];
      for (let item = start; item; item = item.nextElementSibling) {
        if (item instanceof HTMLElement && item.innerText.trim()) parts.push(item.innerText.trim());
      }
      return parts.join('\n');
    };
    return answerText(node.nextElementSibling) || answerText(node.parentElement?.nextElementSibling ?? null);
  });
}
