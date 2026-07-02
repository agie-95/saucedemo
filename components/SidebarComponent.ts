// components/SidebarComponent.ts
import { Page, Locator } from '@playwright/test';

export class SidebarComponent {
  readonly page: Page;
  readonly openMenuButton: Locator;
  readonly resetSidebarLink: Locator;
  readonly closeMenuButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.openMenuButton = page.getByRole('button', { name: 'Open Menu' });
    this.resetSidebarLink = page.getByTestId('reset-sidebar-link');
    this.closeMenuButton = page.getByRole('button', { name: 'Close Menu' });
  }

  async openMenu() {
    await this.openMenuButton.click();
  }

  async resetAppState() {
    await this.openMenu();
    await this.resetSidebarLink.click();
    await this.closeMenuButton.click();
  }

  async closeMenu() {
    await this.closeMenuButton.click();
  }
}