import type { Page } from '@playwright/test';
import { heroSelector, rolePickerName } from '../support/zillow';

export class RoleView {
  constructor(private readonly page: Page) {}

  get picker() {
    return this.page.getByRole('group', { name: rolePickerName, exact: true });
  }

  get change() {
    return this.page.getByRole('button', { name: 'Change', exact: true });
  }

  private get hero() {
    return this.page.locator(heroSelector);
  }


  option(name: RegExp) {
    return this.picker.getByRole('button', { name });
  }

  heading(name: string | RegExp) {
    return this.hero.getByRole('heading', { name, exact: true });
  }

  primaryLink(name: RegExp) {
    return this.hero.getByRole('link', { name });
  }
}
