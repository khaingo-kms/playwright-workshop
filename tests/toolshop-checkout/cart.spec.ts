// spec: specs/toolshop-checkout-test-plan.md (AC2 – Cart Review & Update)
// seed: tests/seed.spec.ts
import { test, expect } from './support/fixtures';
import {
  MESSAGES,
  addToCart,
  attachScreenshotOnFailure,
  cartBadge,
  cartRow,
  expectToast,
  inStockProducts,
  lineTotal,
  money,
  openCart,
} from './support/checkout';

test.describe('AC2 – Cart Review & Update (Step 1)', () => {
  test.afterEach(async ({ page }, testInfo) => {
    await attachScreenshotOnFailure(page, testInfo);
  });

  test('2.1 Cart shows item, quantity, price and line totals with the correct cart total', async ({ page, request }, testInfo) => {
    const [a, b] = await inStockProducts(request, testInfo, 2);
    // 1. Add product A (quantity 2) and product B (quantity 1) to the cart
    await addToCart(page, a, 2, 2);
    await addToCart(page, b, 1, 3);

    // 2. Open the cart
    await openCart(page);
    for (const header of ['Item', 'Quantity', 'Price', 'Total']) {
      await expect(page.getByRole('columnheader', { name: header, exact: true })).toBeVisible();
    }
    await expect(cartRow(page, a).getByTestId('product-title')).toContainText(a.name);
    await expect(cartRow(page, a).getByRole('spinbutton')).toHaveValue('2');
    await expect(cartRow(page, a).getByTestId('product-price')).toHaveText(money(a.price));
    await expect(cartRow(page, a).getByTestId('line-price')).toHaveText(money(lineTotal(a.price, 2)));
    await expect(cartRow(page, b).getByRole('spinbutton')).toHaveValue('1');
    await expect(cartRow(page, b).getByTestId('product-price')).toHaveText(money(b.price));
    await expect(cartRow(page, b).getByTestId('line-price')).toHaveText(money(lineTotal(b.price, 1)));
    // BR4: total = sum of line totals, rounded to 2 decimals
    await expect(page.getByTestId('cart-total')).toHaveText(money(lineTotal(a.price, 2) + lineTotal(b.price, 1)));
    await expect(page.getByRole('button', { name: 'Continue Shopping' })).toBeVisible();
    await expect(page.getByTestId('proceed-1')).toBeVisible();
  });

  test('2.2 Changing a quantity updates line total, cart total and badge', async ({ page, request }, testInfo) => {
    const [product] = await inStockProducts(request, testInfo);
    // 1. Add the product (quantity 1) and open the cart
    await addToCart(page, product, 1, 1);
    await openCart(page);
    await expect(page.getByTestId('cart-total')).toHaveText(money(product.price));

    // 2. Change the quantity to 3 and leave the field
    const row = cartRow(page, product);
    await row.getByRole('spinbutton').fill('3');
    await row.getByRole('spinbutton').press('Tab');
    await expectToast(page, MESSAGES.updated);
    await expect(row.getByTestId('line-price')).toHaveText(money(lineTotal(product.price, 3)));
    await expect(page.getByTestId('cart-total')).toHaveText(money(lineTotal(product.price, 3)));
    await expect(cartBadge(page)).toHaveText('3');
  });

  test('2.3 Deleting an item removes it and updates totals and badge', async ({ page, request }, testInfo) => {
    const [keep, remove] = await inStockProducts(request, testInfo, 2);
    // 1. Add two products and open the cart
    await addToCart(page, keep, 1, 1);
    await addToCart(page, remove, 1, 2);
    await openCart(page);
    await expect(page.getByTestId('cart-total')).toHaveText(money(lineTotal(keep.price, 1) + lineTotal(remove.price, 1)));

    // 2. Click the red delete button in the second product's row.
    // The button has no data-test, role or accessible name, so it is located inside its row.
    await cartRow(page, remove).locator('.btn-danger').click();
    await expectToast(page, MESSAGES.deleted);
    await expect(cartRow(page, remove)).toHaveCount(0);
    await expect(cartRow(page, keep)).toBeVisible();
    await expect(page.getByTestId('cart-total')).toHaveText(money(keep.price));
    await expect(cartBadge(page)).toHaveText('1');
  });

  test('2.4 Cart quantity below 1 is corrected to 1', async ({ page, request }, testInfo) => {
    const [product] = await inStockProducts(request, testInfo);
    // 1. Add the product (quantity 2), open the cart, enter 0 and leave the field
    await addToCart(page, product, 2, 2);
    await openCart(page);
    const row = cartRow(page, product);
    await row.getByRole('spinbutton').fill('0');
    await row.getByRole('spinbutton').press('Tab');
    // BR3: quantity is an integer between 1 and 99
    await expect(row.getByRole('spinbutton')).toHaveValue('1');
    await expect(row.getByTestId('line-price')).toHaveText(money(product.price));
  });

  test('2.5 Continue Shopping returns to the shop', async ({ page, request }, testInfo) => {
    const [product] = await inStockProducts(request, testInfo);
    // 1. Add the product, open the cart and click "Continue Shopping"
    await addToCart(page, product, 1, 1);
    await openCart(page);
    await page.getByRole('button', { name: 'Continue Shopping' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId('cart-total')).toBeHidden();
    await expect(cartBadge(page)).toHaveText('1');
  });

  test('2.6 An empty cart cannot proceed to checkout', async ({ page }) => {
    // 1. With an empty cart, open /checkout
    await page.goto('/checkout');
    // Wait until the wizard has rendered before checking what is missing.
    await expect(page.getByText('Billing Address', { exact: true })).toBeVisible();
    await expect(page.getByRole('table')).toBeHidden();
    // BR2: the cart cannot be empty when proceeding to checkout
    await expect(page.getByTestId('proceed-1')).toBeHidden();
    await expect(cartBadge(page)).toBeHidden();
  });
});
