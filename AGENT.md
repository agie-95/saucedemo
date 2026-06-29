# Project Instructions: Playwright POM Standardization

Standard ini mengikuti **Panduan Playwright POM & Component (Versi 2)**. Seluruh pengembangan automation test di repository ini harus mematuhi aturan berikut.

## 1. Arsitektur & Struktur Folder
Proyek ini menggunakan pola Page Object Model (POM) dengan pemisahan tanggung jawab yang jelas:

- `pages/`: Class untuk tiap halaman (Locator + Action).
- `components/`: Komponen UI yang muncul di banyak halaman (e.g., Navbar, Modal).
- `fixtures/`: Menggunakan `baseTest.ts` untuk menyuntikkan page object ke test.
- `helpers/`:
    - `utils.ts`: Fungsi murni (pure functions).
    - `locator-actions.ts`: Aksi reusable yang menerima parameter `Locator`.
- `test-data/`: File JSON/CSV untuk data pengujian.
- `tests/`: Spec files (`*.spec.ts`) dan setup files (`*.setup.ts`).

## 2. Strategi Locator (Escalation Ladder)
Gunakan locator yang paling stabil dan deskriptif. Jangan langsung menggunakan CSS/XPath.
1. `getByRole()` (Prioritas Utama)
2. `getByLabel()` / `getByPlaceholder()`
3. `getByText()` (Gunakan `{ exact: true }` jika perlu)
4. `getByTestId()` (Minta developer tambahkan `data-testid` jika elemen sulit dicari)
5. **CSS/XPath** (Hanya sebagai pilihan terakhir).

## 3. Aturan Koding
- **Page Objects**: Gunakan nama method berbasis kata kerja (verb-based) seperti `login()`, `uploadFile()`. Jangan gunakan getter untuk locator.
- **Spec Files**: Hanya boleh berisi pemanggilan method dari Page Object dan assertion bisnis. **Dilarang** ada `page.locator()` atau `page.click()` langsung di spec.
- **Auto-waiting**: Gunakan assertion Playwright (e.g., `toBeVisible()`) daripada `waitForTimeout()` atau sleep manual.
- **DRY (Don't Repeat Yourself)**: Jika ada logika yang diulang di >2 tempat, pindahkan ke `helpers` atau `components`.

## 4. Autentikasi & Environment
- **Global Setup**: Autentikasi dilakukan sekali via `tests/auth.setup.ts`.
- **Session Sharing**: Hasil login disimpan di `playwright/.auth/user.json` dan digunakan secara otomatis oleh semua test.
- **Base URL**: Jangan hardcode URL di dalam kode. Gunakan `baseURL` dari config dan path relatif (e.g., `page.goto('/')`).
- **Environment**: Gunakan file `.env` untuk mengatur `BASE_URL`.

## 5. Workflow Pengembangan
1. Buat/update Page Object di `pages/`.
2. Daftarkan Page Object baru di `fixtures/baseTest.ts`.
3. Tulis skenario test di `tests/*.spec.ts` menggunakan fixture.
4. Jalankan dengan `--ui` untuk debug: `npx playwright test --ui`.

## 6. Dokumentasi 
- docs\panduan-playwright-pom-qa.md

---
*Catatan: File ini adalah instruksi hidup. Update jika ada perubahan konvensi tim.*
