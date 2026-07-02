// components/HeaderComponent.ts
import { Page, Locator } from '@playwright/test';

export class HeaderComponent {
  readonly page: Page;
  readonly shoppingCartLink: Locator;
  readonly shoppingCartBadge: Locator;

  constructor(page: Page) {
    this.page = page;
    this.shoppingCartLink = page.getByTestId('shopping-cart-link');
    this.shoppingCartBadge = page.getByTestId('shopping-cart-badge');
  }

  async goToCart() {
    await this.shoppingCartLink.click();
  }

  async getCartCount(): Promise<number> {
    const count = await this.shoppingCartBadge.textContent();
    return count ? parseInt(count, 10) : 0;
  }

  async isCartEmpty(): Promise<boolean> {
    return (await this.shoppingCartBadge.count()) === 0;
  }
}
