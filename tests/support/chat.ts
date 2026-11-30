import { expect, type FrameLocator } from '@playwright/test';
import type { ClientProfile } from './zillow';

export async function submitAndCapture(ace: FrameLocator, chat: ClientProfile['chat'], prompt: string) {
  const input = ace.getByRole('textbox', { name: chat.input, exact: true });
  const send = ace.getByRole('button', { name: chat.send, exact: true });
  const question = ace.getByRole('heading', { name: prompt, exact: true });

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
    answerText = await question.evaluate(node => {
      const answerText = (start: Element | null): string => {
        const parts: string[] = [];
        for (let item = start; item; item = item.nextElementSibling) {
          if (item instanceof HTMLElement && item.innerText.trim()) parts.push(item.innerText.trim());
        }
        return parts.join('\n');
      };
      return answerText(node.nextElementSibling) || answerText(node.parentElement?.nextElementSibling ?? null);
    });
    return answerText.trim();
  }, { timeout: 10_000, message: 'Visible answer content follows the submitted question' }).not.toBe('');
  return { prompt, answerText, elapsedMs: Math.round(performance.now() - started) };
}
