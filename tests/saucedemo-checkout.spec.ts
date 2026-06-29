// tests/saucedemo-checkout.spec.ts
import { test, expect } from '@fixtures/baseTest';
import { generateCheckoutData } from '@helpers/utils';

test.describe('SauceDemo Checkout', () => {
  test('checkout 2 item berhasil', async ({ sauceDemoInventoryPage, sauceDemoCheckoutPage }) => {
    const { firstName, lastName, postalCode } = generateCheckoutData();

    await sauceDemoInventoryPage.goto();

    // Tambah 2 item untuk di-checkout
    await sauceDemoInventoryPage.addItemToCart('sauce-labs-bike-light');
    await sauceDemoInventoryPage.addItemToCart('sauce-labs-fleece-jacket');
    await expect(sauceDemoInventoryPage.shoppingCartBadge).toContainText('2');

    await sauceDemoInventoryPage.shoppingCartLink.click();
    await expect(sauceDemoInventoryPage.item0TitleLink).toBeVisible();
    await expect(sauceDemoInventoryPage.item5TitleLink).toBeVisible();

    await sauceDemoCheckoutPage.goToCheckout();
    await sauceDemoCheckoutPage.fillCheckoutInfo(firstName, lastName, postalCode);
    await sauceDemoCheckoutPage.clickContinue();

    await expect(sauceDemoCheckoutPage.item0TitleLink).toBeVisible();
    await expect(sauceDemoCheckoutPage.item5TitleLink).toBeVisible();

    await sauceDemoCheckoutPage.clickFinish();
    await expect(sauceDemoCheckoutPage.ponyExpressImage).toBeVisible();

    await sauceDemoCheckoutPage.footer.click();
  });

  test('reset app state berhasil', async ({ sauceDemoInventoryPage }) => {
    await sauceDemoInventoryPage.goto();

    // Tambah item ke cart
    await sauceDemoInventoryPage.addItemToCart('sauce-labs-bike-light');
    await sauceDemoInventoryPage.addItemToCart('sauce-labs-fleece-jacket');

    // Reset app state via burger menu
    await sauceDemoInventoryPage.resetAppState();

    // Verifikasi badge cart tidak muncul (reset berhasil)
    await expect(sauceDemoInventoryPage.shoppingCartBadge).not.toBeVisible();
  });
});