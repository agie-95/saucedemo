// pages/SauceDemoInventoryPage.ts
import { Page, Locator } from '@playwright/test';

export class SauceDemoInventoryPage {
  readonly page: Page;
  readonly shoppingCartBadge: Locator;
  readonly shoppingCartLink: Locator;
  readonly item0TitleLink: Locator;
  readonly item5TitleLink: Locator;
  readonly openMenuButton: Locator;
  readonly resetSidebarLink: Locator;
  readonly closeMenuButton: Locator;
  readonly sortDropdown: Locator;
  readonly productPrices: Locator;

  constructor(page: Page) {
    this.page = page;
    this.shoppingCartBadge = page.getByTestId('shopping-cart-badge');
    this.shoppingCartLink = page.getByTestId('shopping-cart-link');
    this.item0TitleLink = page.getByTestId('item-0-title-link');
    this.item5TitleLink = page.getByTestId('item-5-title-link');
    this.openMenuButton = page.getByRole('button', { name: 'Open Menu' });
    this.resetSidebarLink = page.getByTestId('reset-sidebar-link');
    this.closeMenuButton = page.getByRole('button', { name: 'Close Menu' });
    this.sortDropdown = page.getByTestId('product-sort-container');
    this.productPrices = page.locator('.inventory_item_price');
  }

  async goto() {
    await this.page.goto('/inventory.html');
  }

  async addItemToCart(itemName: string) {
    await this.page.getByTestId(`add-to-cart-${itemName}`).click();
  }

  async resetAppState() {
    await this.openMenuButton.click();
    await this.resetSidebarLink.click();
    await this.closeMenuButton.click();
  }

  async sortProducts(option: string) {
    await this.sortDropdown.selectOption(option);
  }

  async getProductPrices(): Promise<number[]> {
    const priceTexts = await this.productPrices.allTextContents();
    return priceTexts.map((text) => parseFloat(text.replace('$', '')));
  }
}