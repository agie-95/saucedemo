// pages/SauceDemoInventoryPage.ts
import { Page, Locator } from '@playwright/test';
import { HeaderComponent } from '../components/HeaderComponent';
import { SidebarComponent } from '../components/SidebarComponent';

export class SauceDemoInventoryPage {
  readonly page: Page;
  readonly shoppingCartBadge: Locator;
  readonly shoppingCartLink: Locator;
  readonly item0TitleLink: Locator;
  readonly item5TitleLink: Locator;
  readonly sortDropdown: Locator;
  readonly productPrices: Locator;
  readonly headerComponent: HeaderComponent;
  readonly sidebarComponent: SidebarComponent;

  constructor(page: Page) {
    this.page = page;
    this.shoppingCartBadge = page.getByTestId('shopping-cart-badge');
    this.shoppingCartLink = page.getByTestId('shopping-cart-link');
    this.item0TitleLink = page.getByTestId('item-0-title-link');
    this.item5TitleLink = page.getByTestId('item-5-title-link');
    this.sortDropdown = page.getByTestId('product-sort-container');
    this.productPrices = page.locator('.inventory_item_price');
    this.headerComponent = new HeaderComponent(page);
    this.sidebarComponent = new SidebarComponent(page);
  }

  async goto() {
    await this.page.goto('/inventory.html');
  }

  async addItemToCart(itemName: string) {
    const selector = `add-to-cart-${itemName}`;
    await this.page.getByTestId(selector).click();
  }

  async goToCart() {
    await this.headerComponent.goToCart();
  }

  async getCartCount(): Promise<number> {
    return await this.headerComponent.getCartCount();
  }

  async isCartEmpty(): Promise<boolean> {
    return await this.headerComponent.isCartEmpty();
  }

  async resetAppState() {
    await this.sidebarComponent.resetAppState();
  }

  async sortProducts(option: string) {
    await this.sortDropdown.selectOption(option);
  }

  async getProductPrices(): Promise<number[]> {
    const priceTexts = await this.productPrices.allTextContents();
    return priceTexts.map((text) => parseFloat(text.replace('$', '')));
  }

  get openMenuButton(): Locator {
    return this.sidebarComponent.openMenuButton;
  }

  get resetSidebarLink(): Locator {
    return this.sidebarComponent.resetSidebarLink;
  }

  get closeMenuButton(): Locator {
    return this.sidebarComponent.closeMenuButton;
  }
}
