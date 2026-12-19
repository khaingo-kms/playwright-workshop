// spec: specs/toolshop-checkout-test-plan.md (AC3a – Guest Checkout)
// seed: tests/seed.spec.ts
import { test, expect } from './support/fixtures';
import {
  addToCart,
  attachScreenshotOnFailure,
  billingFields,
  confirmOrder,
  continueAsGuest,
  fillBillingAddress,
  inStockProducts,
  openCart,
  paymentControls,
  proceedFromCart,
  proceedToPayment,
  uniqueGuest,
} from './support/checkout';

test.describe('AC3a – Guest Checkout (Step 2)', () => {
  test.beforeEach(async ({ page, request }, testInfo) => {
    // Each test reaches step 2 with its own cart item.
    const [product] = await inStockProducts(request, testInfo);
    await addToCart(page, product, 1, 1);
    await openCart(page);
    await proceedFromCart(page);
  });

  test.afterEach(async ({ page }, testInfo) => {
    await attachScreenshotOnFailure(page, testInfo);
  });

  test('4.1 Continue as Guest tab shows its form', async ({ page }) => {
    // 1. Open the "Continue as Guest" tab
    await page.getByRole('tab', { name: 'Continue as Guest' }).click();
    await expect(page.getByText('Checkout without creating an account')).toBeVisible();
    await expect(page.getByTestId('guest-email')).toBeVisible();
    await expect(page.getByTestId('guest-first-name')).toBeVisible();
    await expect(page.getByTestId('guest-last-name')).toBeVisible();
    await expect(page.getByText('First name *', { exact: true })).toBeVisible();
    await expect(page.getByText('Last name *', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Continue as Guest' })).toBeVisible();
  });

  test('4.2 Empty guest form shows the required-field errors', async ({ page }) => {
    // 1. Click "Continue as Guest" without filling any field
    await page.getByRole('tab', { name: 'Continue as Guest' }).click();
    await page.getByRole('button', { name: 'Continue as Guest' }).click();
    await expect(page.getByTestId('guest-email-error')).toHaveText('Email is required');
    await expect(page.getByTestId('guest-first-name-error')).toHaveText('First name is required');
    await expect(page.getByTestId('guest-last-name-error')).toHaveText('Last name is required');
    await expect(page.getByText(/Continuing as guest/)).toBeHidden();
    await expect(page.getByTestId('guest-email')).toBeVisible();
  });

  test('4.3 Invalid guest email shows a format error', async ({ page }) => {
    // 1. Enter "not-an-email" with valid names and submit
    await page.getByRole('tab', { name: 'Continue as Guest' }).click();
    await page.getByTestId('guest-email').fill('not-an-email');
    await page.getByTestId('guest-first-name').fill('Gina');
    await page.getByTestId('guest-last-name').fill('Guest');
    await page.getByRole('button', { name: 'Continue as Guest' }).click();
    await expect(page.getByTestId('guest-email-error')).toHaveText('Email format is invalid');
    await expect(page.getByText(/Continuing as guest/)).toBeHidden();
  });

  test('4.4 Valid guest data continues with an empty billing address', async ({ page }, testInfo) => {
    // 1. Enter a unique email, First name and Last name and submit
    await continueAsGuest(page, uniqueGuest(testInfo));
    await expect(page.getByTestId('proceed-2-guest')).toBeVisible();

    // 2. Click "Proceed to checkout": the guest's billing address starts empty
    await page.getByTestId('proceed-2-guest').click();
    const f = billingFields(page);
    await expect(f.country).toBeVisible();
    await expect(f.country).toHaveValue('');
    for (const field of [f.postalCode, f.houseNumber, f.street, f.city, f.state]) {
      await expect(field).toHaveValue('');
    }
  });

  test('4.5 Guest completes the order and receives an invoice number', async ({ page }, testInfo) => {
    // 1. Continue as a unique guest, fill the billing address and proceed
    await continueAsGuest(page, uniqueGuest(testInfo));
    await page.getByTestId('proceed-2-guest').click();
    await fillBillingAddress(page);
    await proceedToPayment(page);

    // 2. Choose Cash on Delivery and confirm twice
    await paymentControls(page).method.selectOption('cash-on-delivery');
    const invoiceNumber = await confirmOrder(page);
    expect(invoiceNumber).toMatch(/^INV-\d+$/);
  });
});
