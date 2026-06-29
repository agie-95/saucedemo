# Panduan Playwright POM & Component untuk QA Engineer

> **Versi 2** — panduan ini dipakai sebagai standar tim QA dalam menulis automation test dengan Playwright.
> Fokus utama: **maintainable** (gampang diubah saat UI berubah) dan **reusable** (kode tidak ditulis ulang berkali-kali).
> Versi ini menambahkan bagian setup proyek, manajemen autentikasi & environment, selector escalation, dan toolkit debugging — bagian yang paling sering bikin engineer baru nyangkut saat praktik. Ringkasan perubahan ada di bagian akhir.

---

## 0. Prasyarat & Setup Proyek

Sebelum nulis test pertama, pastikan proyek sudah dikonfigurasi dengan benar. Banyak error "import not found" atau "URL tidak konsisten" yang dialami engineer baru sebenarnya berasal dari setup yang belum rapi, bukan dari kode test-nya.

### 0.1 Instalasi

```bash
npm init playwright@latest
# atau, kalau proyek sudah ada:
npm install -D @playwright/test
npx playwright install         # download browser engine
```

### 0.2 `playwright.config.ts`

Satu sumber kebenaran untuk konfigurasi global — **base URL, retry, trace, dan project setup**. Dengan `baseURL` di sini, test tidak perlu lagi menulis URL lengkap berulang kali.

```ts
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test';
import 'dotenv/config'; // butuh: npm i -D dotenv

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,     // gagalkan kalau ada test.only ketinggalan di CI
  retries: process.env.CI ? 2 : 0,  // retry hanya di CI, lokal harus jujur merah
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',

  use: {
    baseURL: process.env.BASE_URL ?? 'https://socialhub.tongkolspace.com',
    trace: 'on-first-retry',        // simpan trace saat retry, untuk debugging
    screenshot: 'only-on-failure',
  },

  projects: [
    // Project khusus untuk login sekali di awal (lihat bagian 8)
    { name: 'setup', testMatch: /.*\.setup\.ts/ },
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'playwright/.auth/user.json', // pakai sesi hasil login
      },
      dependencies: ['setup'], // jalankan project "setup" dulu
    },
  ],
});
```

### 0.3 Path alias di `tsconfig.json`

Spec file di panduan ini meng-import dari `@fixtures/...` dan `@test-data/...`. Alias itu **tidak otomatis ada** — harus didaftarkan dulu. Tanpa ini, import akan error.

```jsonc
// tsconfig.json
{
  "compilerOptions": {
    "baseUrl": ".",
    "resolveJsonModule": true,   // wajib agar bisa import file .json
    "paths": {
      "@fixtures/*":   ["fixtures/*"],
      "@pages/*":      ["pages/*"],
      "@components/*": ["components/*"],
      "@helpers/*":    ["helpers/*"],
      "@test-data/*":  ["test-data/*"]
    }
  }
}
```

Playwright (lewat bundler internalnya) menghormati `paths` ini, jadi `import { test } from '@fixtures/baseTest'` langsung jalan.

### 0.4 `.gitignore`

```gitignore
node_modules/
playwright/.auth/      # sesi login berisi token, JANGAN di-commit
playwright-report/
test-results/
.env
```

---

## 1. Prinsip Dasar

1. **Test file tidak boleh tahu detail UI.** Test hanya bilang "lakukan aksi ini", bukan "klik elemen dengan selector ini".
2. **Dependency hanya boleh mengalir ke bawah.** Test → Page → Component/Helper. Component/Helper tidak boleh memanggil balik ke Page atau Test.
3. **Satu sumber kebenaran untuk satu locator.** Kalau sebuah elemen berubah selector-nya, idealnya kamu cukup edit di **satu file**.
4. **Tidak ada kode mati.** Hapus baris yang di-comment, `console.log` debug, dan locator yang tidak dipakai sebelum PR.
5. **Nama = niat.** Nama method dan locator harus menjelaskan apa yang dilakukan/ditampilkan, bukan bagaimana cara mencarinya di DOM.

> Pegangan paling sederhana saat ragu:
> **"Kalau elemen ini berubah besok, berapa file yang harus aku edit?"**
> Kalau jawabannya lebih dari satu → ada yang perlu di-refactor ke helper atau component.

---

## 2. Struktur Folder

```
project-root/
├── playwright.config.ts        # konfigurasi global (baseURL, retry, projects)
├── tsconfig.json               # path alias (@pages, @helpers, dst.)
├── tests/
│   ├── auth.setup.ts           # login sekali, simpan sesi (lihat bagian 8)
│   ├── sps-score.spec.ts
│   ├── campaign-create.spec.ts
│   └── ...
├── pages/
│   ├── LoginPage.ts
│   ├── CampaignPage.ts
│   ├── SPSPage.ts
│   └── ...
├── components/
│   ├── NavbarComponent.ts
│   ├── FileUploadModalComponent.ts
│   └── ...
├── helpers/
│   ├── locator-actions.ts      # fungsi yang menerima Locator sebagai parameter
│   └── utils.ts                # fungsi murni, tidak menyentuh Page/Locator
├── fixtures/
│   └── baseTest.ts             # inject semua page object ke test
├── flows/                       # opsional, untuk skenario lintas halaman
│   └── loginAndOpenCampaign.ts
├── test-data/
│   ├── user-data.json
│   └── *.csv
└── playwright/.auth/
    └── user.json               # sesi login (auto-generate, JANGAN di-commit)
```

### Kapan sesuatu jadi `component`, bukan bagian dari `page`?

Tanyakan: **"Apakah elemen ini muncul di lebih dari satu halaman dengan perilaku yang sama?"**

- Navbar, sidebar, modal upload file, toast notification → **component** (dipakai di banyak page).
- Form khusus halaman "Create Campaign" → tetap di **CampaignPage**, jangan dipaksa jadi component kalau cuma dipakai sekali.

### Apa isi folder `flows/`?

`flows/` untuk **skenario yang melintasi beberapa page object** dan dipakai berulang — misalnya "login lalu buka halaman campaign tertentu". Ini bukan page object dan bukan helper locator; isinya orkestrasi langkah-langkah yang sudah ada.

```ts
// flows/loginAndOpenCampaign.ts
import { LoginPage } from '@pages/LoginPage';
import { CampaignPage } from '@pages/CampaignPage';
import * as userData from '@test-data/user-data.json';

export async function loginAndOpenCampaign(
  loginPage: LoginPage,
  campaignPage: CampaignPage,
  campaignName: string,
) {
  await loginPage.goto();
  await loginPage.login(userData.adminUser.email, userData.adminUser.password);
  await campaignPage.selectExistingCampaign(campaignName);
}
```

Kalau sebagian besar kebutuhan login sudah ditangani oleh `auth.setup.ts` (bagian 8), `flows/` jadi lebih jarang dipakai — gunakan hanya untuk rangkaian langkah bisnis yang berulang, bukan sekadar login.

---

## 3. Anatomi Page Object yang Baik

```ts
// pages/SPSPage.ts
import { Page, Locator, expect } from '@playwright/test';
import { fillAllWithGenerator, uploadFileViaTrigger } from '@helpers/locator-actions';

export class SPSPage {
  readonly page: Page;

  // --- Locators ---
  readonly manageLabel: Locator;
  readonly existingCampaignOption: Locator;
  readonly inputMultiplePostDataButton: Locator;
  readonly fileOption: Locator;
  readonly fileInput: Locator;
  readonly urlInput: Locator;
  readonly nextButton: Locator;
  readonly scoreButton: Locator;
  readonly successMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    this.manageLabel = page.getByRole('button', { name: 'Manage' });
    this.existingCampaignOption = page.getByLabel('Manage').getByText('Existing Campaign', { exact: true });
    this.inputMultiplePostDataButton = page.getByRole('button', { name: 'Input multiple post data by' });
    this.fileOption = page.getByRole('button', { name: 'File', exact: true });
    this.fileInput = page.locator('input[type="file"]');
    this.urlInput = page.getByRole('textbox', { name: 'https://' });
    this.nextButton = page.getByRole('button', { name: 'Next' });
    this.scoreButton = page.getByRole('button', { name: 'Score' });
    this.successMessage = page.getByLabel('Notifications alt+T').getByRole('listitem');
  }

  // --- Actions (verb-based, bukan getter) ---
  async navigateToExistingCampaign() {
    await this.manageLabel.waitFor({ state: 'visible' });
    await this.manageLabel.hover();
    await this.existingCampaignOption.click();
  }

  async uploadInstagramFile(filePath: string) {
    await uploadFileViaTrigger(this.inputMultiplePostDataButton, this.fileOption, this.fileInput, filePath);
  }

  async setRandomInstagramUrlsForAllRows(generateRandomUrl: () => string) {
    await fillAllWithGenerator(this.urlInput, generateRandomUrl);
  }

  async clickNext() {
    await this.nextButton.click();
  }

  // --- Wait-condition assertion (boleh ada di page object) ---
  async verifySuccess() {
    await expect(
      this.successMessage.filter({ hasText: 'Upload and Scoring Process Completed' }).first()
    ).toBeVisible({ timeout: 100_000 });
  }
}
```

---

## 4. Strategi Locator

### 4.1 Aturan dasar

| Boleh | Hindari |
|---|---|
| `getByRole('button', { name: 'Save' })` | `locator('.btn.btn-primary.mt-2')` |
| `getByLabel('Email')` | `locator('#input-23')` |
| `getByPlaceholder('https://')` | `xpath=//div[3]/div/input` |
| `getByText('Existing Campaign', { exact: true })` | `.nth(3)` tanpa konteks |

Locator berbasis CSS class/ID/XPath rapuh — gampang berubah saat developer ubah styling. Role/label/text mengikuti apa yang dilihat user, jauh lebih stabil.

### 4.2 Selector escalation ladder

Kalau locator yang stabil tidak cukup, **naik tangga ini dari atas ke bawah** — jangan langsung loncat ke CSS/XPath:

1. **`getByRole`** — pilihan pertama, paling dekat dengan cara user & screen reader melihat halaman.
2. **`getByLabel` / `getByPlaceholder`** — untuk field form.
3. **`getByText`** (pakai `{ exact: true }` kalau ambigu) — untuk elemen dengan teks unik.
4. **`getByTestId`** — kalau role/teks ambigu, **minta developer menambahkan `data-testid`**. Ini selector yang sengaja dibuat untuk test, jadi stabil dan eksplisit.
5. **CSS locator** — hanya kalau benar-benar tidak ada pilihan di atas. Buat se-spesifik mungkin dan beri komentar alasannya.
6. **XPath** — pilihan terakhir. Hampir selalu ada cara lebih baik.

> Aturan praktis: kalau kamu sampai pakai `.nth(5)` atau XPath panjang, itu sinyal untuk ngobrol dengan developer soal menambahkan `data-testid`, bukan memaksakan locator rapuh.

---

## 5. Helper yang Reusable

Helper dibagi dua jenis:

**a. Pure helper** (`helpers/utils.ts`) — tidak menyentuh `Page`/`Locator` sama sekali.

```ts
// helpers/utils.ts
export function generateRandomName(prefix: string): string {
  return `${prefix}${Math.random().toString(36).substring(2, 8)}`;
}
```

**b. Locator-action helper** (`helpers/locator-actions.ts`) — menerima `Locator` sebagai parameter, dipakai berulang di banyak page object.

```ts
// helpers/locator-actions.ts
import { Locator, expect } from '@playwright/test';

export async function fillAllWithGenerator(inputs: Locator, generateValue: () => string) {
  const count = await inputs.count();
  for (let i = 0; i < count; i++) {
    const input = inputs.nth(i);
    await input.click();
    await input.clear();
    await input.fill(generateValue());
  }
}

export async function uploadFileViaTrigger(
  triggerButton: Locator,
  fileOption: Locator,
  fileInput: Locator,
  filePath: string,
) {
  await triggerButton.click();
  await expect(fileOption).toBeVisible();
  await fileInput.setInputFiles(filePath);
}
```

**Cek sebelum bikin helper baru:** apakah logic ini sudah ada di file lain dengan bentuk yang hampir sama? Kalau ya — extract ke helper, jangan copy-paste.

---

## 6. Component Object

Dipakai kalau satu blok UI muncul di banyak halaman, misal modal upload file yang sama persis di halaman Campaign dan SPS.

```ts
// components/FileUploadModalComponent.ts
import { Page, Locator, expect } from '@playwright/test';

export class FileUploadModalComponent {
  readonly triggerButton: Locator;
  readonly fileOption: Locator;
  readonly fileInput: Locator;

  constructor(page: Page, triggerName: string) {
    this.triggerButton = page.getByRole('button', { name: triggerName });
    this.fileOption = page.getByRole('button', { name: 'File', exact: true });
    this.fileInput = page.locator('input[type="file"]');
  }

  async upload(filePath: string) {
    await this.triggerButton.click();
    await expect(this.fileOption).toBeVisible();
    await this.fileInput.setInputFiles(filePath);
  }
}
```

Lalu di page object:

```ts
export class SPSPage {
  readonly uploadModal: FileUploadModalComponent;

  constructor(page: Page) {
    this.uploadModal = new FileUploadModalComponent(page, 'Input multiple post data by');
    // ...locator lain
  }

  async uploadInstagramFile(filePath: string) {
    await this.uploadModal.upload(filePath);
  }
}
```

---

## 7. Fixture Setup

Semua page object di-inject lewat fixture, supaya test file tidak pernah menulis `new XxxPage(page)`.

```ts
// fixtures/baseTest.ts
import { test as base } from '@playwright/test';
import { LoginPage } from '@pages/LoginPage';
import { CampaignPage } from '@pages/CampaignPage';
import { SPSPage } from '@pages/SPSPage';

type Fixtures = {
  loginPage: LoginPage;
  campaignPage: CampaignPage;
  spsPage: SPSPage;
};

export const test = base.extend<Fixtures>({
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  campaignPage: async ({ page }, use) => use(new CampaignPage(page)),
  spsPage: async ({ page }, use) => use(new SPSPage(page)),
});

export { expect } from '@playwright/test';
```

> Setiap kali kamu membuat page object baru, **wajib daftarkan di sini**. Kalau tidak, fixture-nya tidak tersedia di spec file.

---

## 8. Autentikasi & Environment

Bagian ini yang paling sering bikin test lambat dan rapuh kalau diabaikan. Dua masalah klasik: (1) login berulang di setiap test, dan (2) URL di-hardcode di mana-mana.

### 8.1 Login sekali, pakai berkali-kali (`storageState`)

Daripada login di setiap test (lambat & rapuh), login **sekali** di awal lalu simpan sesinya. Semua test berikutnya jalan dalam keadaan sudah login.

```ts
// tests/auth.setup.ts
import { test as setup, expect } from '@playwright/test';
import { LoginPage } from '@pages/LoginPage';
import * as userData from '@test-data/user-data.json';

const authFile = 'playwright/.auth/user.json';

setup('authenticate', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(userData.adminUser.email, userData.adminUser.password);

  // Tunggu bukti login benar-benar berhasil sebelum simpan sesi
  await expect(page.getByRole('button', { name: 'Manage' })).toBeVisible();

  await page.context().storageState({ path: authFile });
});
```

Karena di `playwright.config.ts` (bagian 0.2) project `chromium` sudah memakai `storageState: 'playwright/.auth/user.json'` dan `dependencies: ['setup']`, **spec file tidak perlu lagi memanggil login**. Test langsung mulai dari halaman yang sudah ter-autentikasi.

### 8.2 Environment & base URL

Jangan hardcode `https://socialhub.tongkolspace.com/` di spec. URL sudah diatur sebagai `baseURL` di config, jadi:

```ts
await page.goto('/');                 // → https://socialhub.tongkolspace.com/
await page.goto('/campaign/create');  // path relatif saja
```

Untuk environment berbeda (staging vs prod), cukup ganti lewat variabel — **tanpa menyentuh kode test**:

```bash
# .env
BASE_URL=https://staging.socialhub.tongkolspace.com
```

```bash
# atau langsung di command
BASE_URL=https://staging.socialhub.tongkolspace.com npx playwright test
```

---

## 9. Anatomi Spec File

Karena login sudah ditangani `auth.setup.ts` dan URL ditangani `baseURL`, spec jadi makin bersih — fokus murni ke skenario bisnis:

```ts
// tests/sps-score.spec.ts
import { test, expect } from '@fixtures/baseTest';
import { generateRandomName } from '@helpers/utils';

test.describe('SPS Score Management', () => {
  test('should score Instagram campaign successfully', async ({ page, campaignPage, spsPage }) => {
    await page.goto('/'); // sudah login berkat storageState

    await spsPage.navigateToExistingCampaign();
    await campaignPage.selectExistingCampaign('Smart Convergence Strategy');

    await spsPage.uploadInstagramFile('test-data/sps_upload_template_client_instagram.csv');
    await spsPage.setRandomInstagramUrlsForAllRows(() =>
      `https://www.instagram.com/hijabalila?${generateRandomName('').trim()}`
    );

    await spsPage.clickNext();
    await spsPage.verifySuccess();
  });
});
```

**Aturan spec file:**
- Hanya boleh berisi: panggilan method page object, assertion bisnis (`expect`), dan data test.
- Tidak ada `page.locator(...)`, `page.click(...)`, atau selector apa pun langsung di spec.
- Tidak ada `console.log` debug yang dibiarkan menumpuk.
- Komentar bernomor (`// 1. Login`, `// 2. ...`) boleh dipakai untuk memandu pembaca, tapi jangan jadi pengganti nama method yang jelas.

---

## 10. Naming Convention Cepat

| Item | Format | Contoh |
|---|---|---|
| File page object | `PascalCase` + `Page.ts` | `SPSPage.ts` |
| File component | `PascalCase` + `Component.ts` | `NavbarComponent.ts` |
| File helper | `kebab-case.ts` | `locator-actions.ts` |
| File setup | `kebab-case.setup.ts` | `auth.setup.ts` |
| File spec | `kebab-case.spec.ts` | `sps-score.spec.ts` |
| Locator property | `camelCase`, nama elemen | `nextButton`, `successMessage` |
| Method aksi | verb + objek | `uploadInstagramFile`, `clickScore` |
| Method assertion/wait | `verifyX` / `waitForX` | `verifySuccess` |

---

## 11. Toolkit Debugging

Ini alat wajib yang bikin engineer baru jauh lebih cepat menyelesaikan test yang merah — tanpa nebak-nebak.

| Perintah | Gunanya |
|---|---|
| `npx playwright test --ui` | **Mode favorit untuk belajar.** Lihat test jalan langkah demi langkah, inspect locator, time-travel. |
| `npx playwright test --debug` | Step-through dengan inspector, jeda di setiap aksi. |
| `npx playwright test sps-score --headed` | Jalankan satu file dengan browser terlihat. |
| `npx playwright codegen <url>` | Rekam aksi jadi kode. **Catatan:** hasilnya mentah — refactor dulu ke POM, jangan commit langsung. |
| `npx playwright show-trace trace.zip` | Buka trace dari test yang gagal (otomatis tersimpan saat retry, lihat config 0.2). |
| `await page.pause()` | Sisipkan sementara untuk berhenti di titik tertentu (jangan ikut di-commit). |

> Saran alur saat test merah: jalankan ulang dengan `--ui`, cari di langkah mana locator tidak ketemu, perbaiki **di page object** (bukan di spec), lalu jalankan lagi.

---

## 12. Checklist Sebelum Submit PR

- [ ] Tidak ada baris yang di-comment (`// await ...`) tersisa.
- [ ] Tidak ada `console.log` debug atau `await page.pause()` yang ketinggalan.
- [ ] Locator pakai `getByRole`/`getByLabel`/`getByText`/`getByPlaceholder` (atau `getByTestId`), bukan CSS/XPath, kecuali benar-benar tidak ada pilihan lain.
- [ ] Tidak ada `waitForTimeout()` / sleep manual.
- [ ] Kalau ada 2+ method dengan logic mirip → sudah ditarik ke helper.
- [ ] Kalau ada UI yang dipakai di >1 halaman → sudah jadi component, bukan diduplikasi.
- [ ] Spec file tidak mengandung locator/selector langsung dan tidak hardcode URL penuh (pakai `baseURL`).
- [ ] Semua page object baru sudah didaftarkan di `fixtures/baseTest.ts`.
- [ ] Tidak ada `test.only` yang ketinggalan.
- [ ] File sesi (`playwright/.auth/`) tidak ikut ter-commit.
- [ ] Nama method jelas tanpa perlu baca implementasinya.

---

## 13. Anti-Pattern yang Harus Dihindari

1. **Locator duplikat dengan nama berbeda** — dua property menunjuk ke elemen yang sama persis. Kalau dua nama merujuk elemen yang sama secara konsep, gunakan satu nama saja.
2. **Copy-paste method untuk page/komponen berbeda** — kalau isi method 90% sama, ekstrak ke helper dengan parameter yang membedakan.
3. **`page.locator()` langsung di spec file** — bikin test rapuh dan menyebar tanggung jawab locator ke banyak tempat.
4. **Assertion bisnis di dalam page object** — page object hanya boleh punya "wait condition", bukan keputusan pass/fail skenario.
5. **`waitForTimeout()`** — selalu pakai auto-waiting Playwright (`toBeVisible()`, `waitFor()`), bukan `sleep`.
6. **God Page Object** — satu page object dengan 30+ locator yang sebenarnya terdiri dari beberapa blok UI berbeda. Pecah jadi component.
7. **Login berulang di setiap test** — gunakan `storageState` (bagian 8.1), bukan memanggil `login()` di setiap spec.
8. **Hardcode URL penuh di spec** — gunakan `baseURL` + path relatif (bagian 8.2).
9. **Commit hasil `codegen` mentah** — selalu refactor ke struktur POM dulu.

---

## 14. Alur Kerja Singkat saat Menulis Test Baru

1. Buka halaman yang mau ditest, identifikasi **aksi apa saja yang dilakukan user** (bukan elemen apa yang ada).
2. Cek apakah page object untuk halaman itu sudah ada. Kalau belum, buat baru dan daftarkan di fixture.
3. Cek apakah blok UI yang dipakai sudah ada sebagai component di halaman lain. Kalau ya, reuse.
4. Tulis method aksi di page object/component — locator + interaksi.
5. Tulis spec file yang hanya memanggil method-method tersebut + assertion bisnis (asumsikan sudah login lewat `storageState`).
6. Jalankan test (`--ui` untuk yang pertama kali), pastikan hijau, lalu cek checklist di bagian 12 sebelum PR.

---

## 15. Glosarium Singkat

| Istilah | Arti |
|---|---|
| **POM** (Page Object Model) | Pola desain: tiap halaman direpresentasikan satu class yang menyimpan locator + aksi. |
| **Locator** | Objek Playwright yang "menunjuk" ke elemen di halaman; baru benar-benar dicari saat dipakai. |
| **Fixture** | Mekanisme Playwright untuk menyiapkan & menyuntikkan dependency (mis. page object) ke test. |
| **`storageState`** | Cuplikan sesi browser (cookie + localStorage) yang bisa disimpan & dipakai ulang agar tidak login berulang. |
| **Auto-waiting** | Playwright otomatis menunggu elemen siap (visible, enabled) sebelum aksi — pengganti `sleep`. |
| **Trace** | Rekaman lengkap (snapshot DOM, network, log) dari satu run test, dibuka via Trace Viewer untuk debugging. |
| **`data-testid`** | Atribut khusus yang ditambahkan developer untuk dipegang test; stabil karena tidak terkait styling. |

---

## Ringkasan Perubahan dari Versi Sebelumnya

Bagian yang **ditambahkan** di versi ini (sisanya dipertahankan):

- **Bagian 0 — Prasyarat & Setup Proyek**: instalasi, `playwright.config.ts`, path alias `tsconfig.json`, `.gitignore`. Ini menjelaskan dari mana alias `@fixtures`/`@test-data` di contoh spec berasal.
- **Bagian 4.2 — Selector escalation ladder**: urutan fallback locator yang jelas, termasuk kapan minta `data-testid`.
- **Bagian 8 — Autentikasi & Environment**: pola login sekali via `storageState` + pengaturan `baseURL`/environment. Spec di bagian 9 ikut disederhanakan (tidak lagi login manual).
- **Bagian 11 — Toolkit Debugging**: perintah praktis (`--ui`, `--debug`, trace viewer, codegen).
- **Bagian 15 — Glosarium**: definisi istilah untuk engineer yang benar-benar baru.
- Checklist & anti-pattern diperluas mengikuti tambahan di atas.
