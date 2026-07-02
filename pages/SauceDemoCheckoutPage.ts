// pages/SauceDemoCheckoutPage.ts
import { Page, Locator } from '@playwright/test';
import { HeaderComponent } from '../components/HeaderComponent';

export class SauceDemoCheckoutPage {
  readonly page: Page;
  readonly headerComponent: HeaderComponent;
  readonly checkoutButton: Locator;
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly postalCodeInput: Locator;
  readonly continueButton: Locator;
  readonly finishButton: Locator;
  readonly ponyExpressImage: Locator;
  readonly footer: Locator;
  readonly item0TitleLink: Locator;
  readonly item5TitleLink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.headerComponent = new HeaderComponent(page);
    this.checkoutButton = page.getByTestId('checkout');
    this.firstNameInput = page.getByTestId('firstName');
    this.lastNameInput = page.getByTestId('lastName');
    this.postalCodeInput = page.getByTestId('postalCode');
    this.continueButton = page.getByTestId('continue');
    this.finishButton = page.getByTestId('finish');
    this.ponyExpressImage = page.getByTestId('pony-express');
    this.footer = page.getByTestId('footer');
    this.item0TitleLink = page.getByTestId('item-0-title-link');
    this.item5TitleLink = page.getByTestId('item-5-title-link');
  }

  async goToCheckout() {
    await this.checkoutButton.click();
  }

  async fillCheckoutInfo(firstName: string, lastName: string, postalCode: string) {
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);
    await this.postalCodeInput.fill(postalCode);
  }

  async clickContinue() {
    await this.continueButton.click();
  }

  async clickFinish() {
    await this.finishButton.click();
  }

  get shoppingCartBadge(): Locator {
    return this.headerComponent.shoppingCartBadge;
  }

  get shoppingCartLink(): Locator {
    return this.headerComponent.shoppingCartLink;
  }
}
