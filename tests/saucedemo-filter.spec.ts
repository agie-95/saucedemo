// tests/saucedemo-filter.spec.ts
import { test, expect } from '@fixtures/baseTest';

test.describe('SauceDemo Filter', () => {
  test('sort harga terendah ke tertinggi', async ({ sauceDemoInventoryPage }) => {
    await sauceDemoInventoryPage.goto();

    // Sort by price low to high
    await sauceDemoInventoryPage.sortProducts('lohi');

    // Ambil semua harga produk
    const prices = await sauceDemoInventoryPage.getProductPrices();
    console.log('Harga setelah sort lohi:', prices);

    // Verifikasi semua harga terurut ascending
    const sortedPrices = [...prices].sort((a, b) => a - b);
    console.log('Harga setelah di-sort manual:', sortedPrices);
    console.log('Apakah sudah terurut?', JSON.stringify(prices) === JSON.stringify(sortedPrices));

    expect(prices).toEqual(sortedPrices);
    expect(prices[0]).toBeLessThan(prices[prices.length - 1]); // pertama < terakhir
  });

  test('sort harga tertinggi ke terendah', async ({ sauceDemoInventoryPage }) => {
    await sauceDemoInventoryPage.goto();

    // Sort by price high to low
    await sauceDemoInventoryPage.sortProducts('hilo');

    // Ambil semua harga produk
    const prices = await sauceDemoInventoryPage.getProductPrices();
    console.log('Harga setelah sort hilo:', prices);

    // Verifikasi semua harga terurut descending
    const sortedPrices = [...prices].sort((a, b) => b - a);
    console.log('Harga setelah di-sort manual descending:', sortedPrices);
    console.log('Apakah sudah terurut?', JSON.stringify(prices) === JSON.stringify(sortedPrices));

    expect(prices).toEqual(sortedPrices);
    expect(prices[0]).toBeGreaterThan(prices[prices.length - 1]); // pertama > terakhir
  });
});