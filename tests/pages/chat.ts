import { expect, type Page } from '@playwright/test';
import { chat } from '../support/zillow';

export class Chat {
  constructor(private readonly page: Page) {}

  get input() {
    return this.page.getByRole('textbox', { name: chat.input, exact: true });
  }

  get sendButton() {
    return this.page.getByRole('button', { name: chat.send, exact: true });
  }

  get view() {
    return this.page.getByRole('dialog', { name: chat.history, exact: true });
  }

  get sidebar() {
    return this.page.getByRole('complementary', { name: chat.history, exact: true });
  }

  get newChat() {
    return this.sidebar.getByRole('button', { name: 'New chat', exact: true });
  }

  get clearAll() {
    return this.sidebar.getByRole('button', { name: 'Clear all', exact: true });
  }

  get back() {
    return this.sidebar.getByRole('button', { name: 'Back', exact: true });
  }

  get openHistory() {
    return this.page.getByRole('button', { name: /^Open your history/ });
  }

  get drawerNewChat() {
    return this.view.getByRole('button', { name: 'New chat', exact: true, disabled: false });
  }

  get closeHistory() {
    return this.view.getByRole('button', { name: 'Close your history', exact: true });
  }

  get emptyState() {
    return this.view.getByText('What would you like to know?', { exact: true });
  }

  get stopGenerating() {
    return this.page.getByRole('button', { name: 'Stop generating', exact: true });
  }

  private get notifications() {
    return this.page.getByRole('region', { name: /Notifications/ });
  }

  get failure() {
    return this.notifications.getByText('Conversation failed', { exact: true });
  }

  get closeToast() {
    return this.notifications.getByRole('button', { name: 'Close toast', exact: true });
  }

  get zillowSource() {
    return this.view.getByRole('link')
      .and(this.page.locator('a[href^="https://www.zillow.com/"]')).first();
  }

  get sources() {
    return this.view.getByRole('button', { name: /show the pages this comes from/i }).first();
  }

  question(prompt: string) {
    return this.page.getByRole('heading', { name: prompt, exact: true });
  }

  historyEntry(prompt: string) {
    return this.sidebar.getByRole('button', { name: prompt, exact: true });
  }

  removeEntry(prompt: string) {
    return this.sidebar.getByRole('button', { name: `Remove “${prompt}”`, exact: true });
  }

  async submitAndCapture(prompt: string) {
    await this.input.fill(prompt);
    const started = performance.now();
    await this.sendButton.click();
    await expect(this.question(prompt)).toBeVisible({ timeout: 40_000 });

    await expect.poll(() => this.readReply(prompt), {
      timeout: 40_000, message: 'Answer text appears after the submitted question',
    }).not.toBe('');
    const elapsedMs = Math.round(performance.now() - started);

    await expect(this.stopGenerating).toBeHidden({ timeout: 40_000 });
    const answerText = await this.readReply(prompt);
    expect(answerText, 'The finished reply has visible content').not.toBe('');
    expect(answerText, 'ACE returns a reply rather than a technical error')
      .not.toMatch(/^(?:error(?:[:.!]|$)|something went wrong\b|an (?:unexpected )?error occurred\b|failed to (?:load|generate)\b)/i);
    return { prompt, answerText, elapsedMs };
  }

  readReply(prompt: string) {
    return this.question(prompt).evaluate(node => {
      const loading = /^(Understanding your question|Finding sources|Composing your answer)(?:\.{3}|…)?$/i;
      const answerText = (start: Element | null): string => {
        const parts: string[] = [];
        for (let item = start; item; item = item.nextElementSibling) {
          if (item instanceof HTMLElement && item.getClientRects().length) parts.push(item.innerText);
        }
        return parts.join('\n').split('\n').filter(line => !loading.test(line.trim())).join('\n').trim();
      };
      return answerText(node.nextElementSibling) || answerText(node.parentElement?.nextElementSibling ?? null);
    });
  }
}
