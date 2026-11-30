import type { Page } from '@playwright/test';
import { faqHeading, heroSelector, initialHeading } from '../support/zillow';

export class InitialView {
  constructor(private readonly page: Page) {}

  get heading() {
    return this.page.getByRole('heading', { name: initialHeading, exact: true });
  }

  get comparison() {
    return this.page.getByRole('heading', { name: /^Prefer to compare/ });
  }

  get rentalManager() {
    return this.page.getByRole('heading', { name: 'Rental Manager, an all-in-one solution', exact: true });
  }

  get faqHeading() {
    return this.page.getByRole('heading', { name: faqHeading, exact: true });
  }

  get video() {
    return this.page.getByRole('button', { name: /^Play video: Zillow Rentals/ });
  }

  private get hero() {
    return this.page.locator(heroSelector);
  }


  primaryLink(name: RegExp) {
    return this.hero.getByRole('link', { name });
  }

  faqQuestion(name: string) {
    return this.page.getByRole('button', { name, exact: true });
  }

  faqAnswer(name: string) {
    return this.page.getByRole('region', { name, exact: true });
  }
}
