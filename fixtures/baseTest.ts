import { test as base } from '@playwright/test';
import { SauceDemoLoginPage } from '@pages/SauceDemoLoginPage';
import { SauceDemoInventoryPage } from '@pages/SauceDemoInventoryPage';
import { SauceDemoCheckoutPage } from '@pages/SauceDemoCheckoutPage';

type Fixtures = {
  sauceDemoLoginPage: SauceDemoLoginPage;
  sauceDemoInventoryPage: SauceDemoInventoryPage;
  sauceDemoCheckoutPage: SauceDemoCheckoutPage;
};

export const test = base.extend<Fixtures>({
  sauceDemoLoginPage: async ({ page }, use) => use(new SauceDemoLoginPage(page)),
  sauceDemoInventoryPage: async ({ page }, use) => use(new SauceDemoInventoryPage(page)),
  sauceDemoCheckoutPage: async ({ page }, use) => use(new SauceDemoCheckoutPage(page)),
});

export { expect } from '@playwright/test';
