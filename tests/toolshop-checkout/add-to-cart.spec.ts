// spec: specs/toolshop-checkout-test-plan.md (AC1 – Add Product to Cart)
// seed: tests/seed.spec.ts
import { test, expect } from './support/fixtures';
import {
  MESSAGES,
  addToCart,
  attachScreenshotOnFailure,
  cartBadge,
  expectToast,
  inStockProducts,
  money,
  outOfStockProduct,
} from './support/checkout';

test.describe('AC1 – Add Product to Cart', () => {
  test.afterEach(async ({ page }, testInfo) => {
    await attachScreenshotOnFailure(page, testInfo);
  });

  test('1.1 Product detail page shows name, price, description, quantity selector and Add to cart', async ({ page, request }, testInfo) => {
    const [product] = await inStockProducts(request, testInfo);
    // 1. Open the product detail page of an in-stock product
    await page.goto(`/product/${product.id}`);
    await expect(page.getByRole('heading', { level: 1, name: product.name })).toBeVisible();
    await expect(page.getByText(money(product.price), { exact: true })).toBeVisible();
    await expect(page.getByText(product.description.slice(0, 40))).toBeVisible();
    const quantity = page.getByRole('spinbutton', { name: 'Quantity' });
    await expect(quantity).toHaveValue('1');
    await expect(quantity).toHaveAttribute('min', '1');
    await expect(quantity).toHaveAttribute('max', '99');
    await expect(page.getByRole('button', { name: 'Add to cart' })).toBeEnabled();
  });

  test('1.2 Adding an in-stock product shows a toast and updates the cart badge', async ({ page, request }, testInfo) => {
    const [product] = await inStockProducts(request, testInfo);
    // 1. Open the product page and set Quantity to 2
    await page.goto(`/product/${product.id}`);
    const quantity = page.getByRole('spinbutton', { name: 'Quantity' });
    await quantity.fill('2');
    await expect(quantity).toHaveValue('2');

    // 2. Click "Add to cart"
    await page.getByRole('button', { name: 'Add to cart' }).click();
    await expectToast(page, MESSAGES.added);
    await expect(cartBadge(page)).toHaveText('2');
  });

  test('1.3 Quantity boundaries: 99 is accepted and 100 is limited to 99', async ({ page, request }, testInfo) => {
    const [product] = await inStockProducts(request, testInfo);
    // 1. Enter 100 in Quantity and leave the field
    await page.goto(`/product/${product.id}`);
    const quantity = page.getByRole('spinbutton', { name: 'Quantity' });
    await quantity.fill('100');
    await quantity.blur();
    await expect(quantity).toHaveValue('99');

    // 2. Click "Add to cart" (no order is placed, so no stock is used)
    await page.getByRole('button', { name: 'Add to cart' }).click();
    await expectToast(page, MESSAGES.added);
    await expect(cartBadge(page)).toHaveText('99');
  });

  test('1.4 Cart badge shows the total quantity of several products', async ({ page, request }, testInfo) => {
    const [first, second] = await inStockProducts(request, testInfo, 2);
    // 1. Add the first product with quantity 2
    await addToCart(page, first, 2, 2);

    // 2. Add a second product with quantity 1
    await addToCart(page, second, 1, 3);
  });

  test('1.5 Out-of-stock product cannot be added to the cart', async ({ page, request }) => {
    const product = await outOfStockProduct(request);
    // 1. Open the product page of a product marked "Out of stock"
    await page.goto(`/product/${product.id}`);
    await expect(page.getByRole('heading', { level: 1, name: product.name })).toBeVisible();
    await expect(page.getByText('Out of stock')).toBeVisible();
    // BR8: out-of-stock products cannot be added to the cart
    await expect(page.getByRole('button', { name: 'Add to cart' })).toBeDisabled();
    await expect(page.getByRole('spinbutton', { name: 'Quantity' })).toBeDisabled();
  });
});
