import { test, expect, type Locator } from '@playwright/test';

// Session 2 homework — 3 tests whose assertions fail if the feature they cover breaks.
// Read-only against the shared Toolshop.

async function prices(locator: Locator): Promise<number[]> {
  return (await locator.allTextContents()).map((text) => Number(text.replace('$', '')));
}

test.describe('Session 2 homework', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('product-name')).toHaveCount(9);
  });

  test('sorting by Price (High - Low) lists products from most to least expensive', async ({ page }) => {
    const productPrices = page.getByTestId('product-price');

    await page.getByTestId('sort').selectOption({ label: 'Price (High - Low)' });

    // The default order is not price-sorted, so this only passes once the sort is applied.
    await expect
      .poll(async () => {
        const values = await prices(productPrices);
        return values.length === 9 && values.every((price, i) => i === 0 || values[i - 1] >= price);
      })
      .toBe(true);
  });

  test('Categories > Power Tools shows only power tools', async ({ page }) => {
    await page.getByTestId('nav-categories').click();
    await page.getByTestId('nav-power-tools').click();

    await expect(page).toHaveURL(/\/category\/power-tools$/);
    await expect(page.getByTestId('page-title')).toHaveText('Category: Power Tools');
    const names = page.getByTestId('product-name');
    await expect(names.filter({ hasText: 'Cordless Drill 12V' })).toHaveCount(1);
    await expect(names.filter({ hasText: 'Pliers' })).toHaveCount(0);
  });

  test('eco-friendly filter shows only products with an ECO badge', async ({ page }) => {
    const names = page.getByTestId('product-name');

    await page.getByTestId('eco-friendly-filter').check();

    await expect(page.getByTestId('eco-friendly-filter')).toBeChecked();
    await expect(names.filter({ hasText: 'Combination Pliers' })).toHaveCount(0);
    await expect(names.filter({ hasText: 'Wood Saw' })).toHaveCount(1);
    const count = await names.count();
    expect(count).toBeGreaterThan(0);
    await expect(page.getByTestId('eco-badge')).toHaveCount(count);
  });
});
