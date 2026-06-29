// tests/saucedemo-login.standalone.spec.ts
import { test, expect } from '@fixtures/baseTest';

test.describe('SauceDemo Login', () => {
  test('login gagal dengan password salah', async ({ sauceDemoLoginPage }) => {
    await sauceDemoLoginPage.goto();
    await sauceDemoLoginPage.login('standard_user', 'secret_user');
    await expect(sauceDemoLoginPage.errorMessage).toBeVisible();
  });

  test('login berhasil dengan password benar', async ({ page, sauceDemoLoginPage }) => {
    await sauceDemoLoginPage.goto();
    await sauceDemoLoginPage.login('standard_user', 'secret_sauce');

    await expect(page).toHaveURL(/inventory/);
    await expect(page.getByTestId('title')).toBeVisible();
  });
});
