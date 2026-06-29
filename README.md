# AutomationExercise

Automation testing project menggunakan **Playwright** dengan **Page Object Model (POM)** untuk menguji [SauceDemo](https://www.saucedemo.com).

---

## Daftar Isi

- [Struktur Project](#struktur-project)
- [Prasyarat & Instalasi](#prasyarat--instalasi)
- [Cara Menjalankan Test](#cara-menjalankan-test)
- [Test yang Tersedia](#test-yang-tersedia)
- [Pola & Konvensi](#pola--konvensi)
  - [Page Object Model (POM)](#page-object-model-pom)
  - [Fixtures](#fixtures)
  - [Helpers](#helpers)
  - [Data Random dengan Faker](#data-random-dengan-faker)
- [Cara Menambah Test Baru](#cara-menambah-test-baru)

---

## Struktur Project

```
AutomationExercise/
+-- fixtures/
¦   +-- baseTest.ts              # Fixture Playwright (inject page object ke test)
+-- helpers/
¦   +-- utils.ts                 # Fungsi bantu (generate data random, dll)
+-- pages/
¦   +-- SauceDemoLoginPage.ts    # Page object halaman login
¦   +-- SauceDemoInventoryPage.ts# Page object halaman inventory
¦   +-- SauceDemoCheckoutPage.ts # Page object halaman checkout
+-- tests/
¦   +-- auth.setup.ts            # Login sekali, simpan sesi (storageState)
¦   +-- saucedemo-login.standalone.spec.ts  # Test fitur login
¦   +-- saucedemo-checkout.spec.ts          # Test checkout (pake sesi dari setup)
+-- playwright.config.ts
+-- tsconfig.json
+-- package.json
+-- README.md
```

---

## Prasyarat & Instalasi

### Prasyarat

- [Node.js](https://nodejs.org/) versi 18+
- Playwright browser engine

### Instalasi

```bash
npm install
npx playwright install
```

---

## Cara Menjalankan Test

### Semua test

```bash
npx playwright test
```

### Project tertentu

```bash
npx playwright test --project=standalone
npx playwright test --project=chromium
```

### File test tertentu

```bash
npx playwright test tests/saucedemo-checkout.spec.ts
npx playwright test tests/saucedemo-login.standalone.spec.ts
```

### Kombinasi project + file

```bash
npx playwright test tests/saucedemo-checkout.spec.ts --project=chromium
```

### Filter judul test

```bash
npx playwright test --grep "login"
npx playwright test --grep "checkout"
```

### Mode headed (browser muncul)

```bash
npx playwright test --headed
```

### Lihat daftar test

```bash
npx playwright test --list
```

### Buka report HTML

```bash
npx playwright show-report
```

---

## Test yang Tersedia

| File | Project | Skenario |
|------|---------|----------|
| `auth.setup.ts` | `setup` | Login 1x, simpan sesi ke storageState |
| `saucedemo-login.standalone.spec.ts` | `standalone` | Login gagal (password salah) + login berhasil |
| `saucedemo-checkout.spec.ts` | `chromium` | Checkout 2 item (tanpa login manual, pakai sesi dari setup) |

---

## Pola & Konvensi

### Page Object Model (POM)

Setiap halaman web punya **satu class** yang menyimpan:

- **Locator** — sebagai property `readonly` (satu sumber kebenaran)
- **Method aksi** — verb-based (`goto`, `login`, `fillCheckoutInfo`, dll)

```ts
// pages/SauceDemoLoginPage.ts
export class SauceDemoLoginPage {
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    this.usernameInput = page.getByPlaceholder('Username');
    this.passwordInput = page.getByPlaceholder('Password');
    this.loginButton = page.getByRole('button', { name: 'Login' });
    this.errorMessage = page.getByTestId('error');
  }

  async goto() {
    await this.page.goto('/');
  }

  async login(username: string, password: string) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }
}
```

**Aturan:**
- Test file **tidak boleh tahu** selector — semua selector di page object
- Page object hanya boleh punya wait-condition, **bukan assertion bisnis** (pass/fail)
- Kalau satu blok UI dipakai di banyak halaman ? jadikan **component** terpisah

### Fixtures

Semua page object didaftarkan di `fixtures/baseTest.ts` supaya bisa di-inject otomatis ke test:

```ts
// fixtures/baseTest.ts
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
```

Test tinggal panggil:

```ts
test('sesuatu', async ({ sauceDemoInventoryPage }) => {
  await sauceDemoInventoryPage.goto();
  await sauceDemoInventoryPage.addItemToCart('sauce-labs-bike-light');
});
```

### Helpers

Logika yang dipakai ulang di banyak test ditarik ke `helpers/`, bukan ditulis inline di spec.

```ts
// helpers/utils.ts
import { faker } from '@faker-js/faker';

export function generateCheckoutData() {
  return {
    firstName: faker.person.firstName(),
    lastName: faker.person.lastName(),
    postalCode: faker.location.zipCode('#####'),
  };
}
```

### Data Random dengan Faker

Gunakan `@faker-js/faker` untuk data test yang realistis dan tidak hardcode.

```ts
import { generateCheckoutData } from '@helpers/utils';

const { firstName, lastName, postalCode } = generateCheckoutData();
```

---

## Cara Menambah Test Baru

1. **Cek** apakah halaman yang mau di-test sudah ada page object-nya
   - Sudah ? gunakan fixture yang sudah ada
   - Belum ? buat page object baru di `pages/`
2. **Daftarkan** page object baru di `fixtures/baseTest.ts`
3. **Gunakan helper** yang sudah ada di `helpers/utils.ts`; kalau belum ada, buat fungsi baru di sana
4. **Buat file test** di `tests/`:
   - Butuh login? ? pakai nama `*.spec.ts` (masuk project `chromium`, otomatis pakai `storageState`)
   - Tidak butuh login? ? pakai nama `*.standalone.spec.ts` (masuk project `standalone`)
5. **Tulis skenario** — panggil method page object, tambah assertion
6. **Jalankan** dengan `npx playwright test`
