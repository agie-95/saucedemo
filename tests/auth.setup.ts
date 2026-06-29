// tests/auth.setup.ts
import { test as setup } from '@playwright/test';
import { SauceDemoLoginPage } from '@pages/SauceDemoLoginPage';

const authFile = 'playwright/.auth/user.json';

setup('authenticate', async ({ page }) => {
  const loginPage = new SauceDemoLoginPage(page);
  await loginPage.goto();
  await loginPage.login('standard_user', 'secret_sauce');

  await page.context().storageState({ path: authFile });
});
