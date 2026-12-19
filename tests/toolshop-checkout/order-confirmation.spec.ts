// spec: specs/toolshop-checkout-test-plan.md (AC6 – Order Confirmation)
// seed: tests/seed.spec.ts
import type { Page } from '@playwright/test';
import { test, expect } from './support/fixtures';
import {
  CUSTOMERS,
  addToCart,
  attachScreenshotOnFailure,
  billingFields,
  confirmOrder,
  fillBillingAddress,
  fillCreditCard,
  inStockProducts,
  loginOnStep2,
  money,
  openCart,
  paymentControls,
  proceedFromCart,
  proceedToPayment,
  reachPaymentAsGuest,
} from './support/checkout';

const textbox = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });

// Valid data for every payment method (AC5) used for the happy paths.
const PAYMENT_METHODS: { label: string; value: string; fill: (page: Page) => Promise<void> }[] = [
  {
    label: 'Bank Transfer',
    value: 'bank-transfer',
    fill: async (page) => {
      await textbox(page, 'Bank Name').fill('First Bank');
      await textbox(page, 'Account Name').fill('Gina Guest');
      await textbox(page, 'Account Number').fill('123456789');
    },
  },
  { label: 'Cash on Delivery', value: 'cash-on-delivery', fill: async () => {} },
  { label: 'Credit Card', value: 'credit-card', fill: (page) => fillCreditCard(page) },
  {
    label: 'Buy Now Pay Later',
    value: 'buy-now-pay-later',
    fill: async (page) => {
      await page.getByRole('combobox', { name: 'Monthly Installments' }).selectOption('3');
    },
  },
  {
    label: 'Gift Card',
    value: 'gift-card',
    fill: async (page) => {
      await textbox(page, 'Gift Card Number').fill('ABCD1234EFGH5678');
      await textbox(page, 'Validation Code').fill('AB12');
    },
  },
];

test.describe('AC6 – Order Confirmation', () => {
  test.afterEach(async ({ page }, testInfo) => {
    await attachScreenshotOnFailure(page, testInfo);
  });

  test('7.1 Logged-in customer order appears in My account → Invoices', async ({ page, request }, testInfo) => {
    // Each browser project uses its own demo account, so parallel runs do not race for the top row.
    const customer = testInfo.project.name === 'firefox' ? CUSTOMERS.jack : CUSTOMERS.jane;

    // 1. Sign in on step 2, fill a valid address and pay with Credit Card
    const [product] = await inStockProducts(request, testInfo);
    await addToCart(page, product, 1, 1);
    await openCart(page);
    // The invoice must show the total the customer saw in the cart.
    const cartTotal = (await page.getByTestId('cart-total').textContent())?.trim() ?? '';
    await proceedFromCart(page);
    await loginOnStep2(page, customer.email, customer.password);
    await expect(page.getByText(`Hello ${customer.name}, you are already logged in.`, { exact: false })).toBeVisible();
    await page.getByTestId('proceed-2').click();
    await expect(billingFields(page).country).toBeVisible();
    // The customer's profile pre-fills part of the address asynchronously: wait for it first.
    await fillBillingAddress(page, { prefilled: true });
    const street = await billingFields(page).street.inputValue();
    await proceedToPayment(page);
    await paymentControls(page).method.selectOption('credit-card');
    await fillCreditCard(page, { holder: customer.name });

    // 2. Confirm twice: payment, then order (also checks that the cart badge disappears)
    const invoiceNumber = await confirmOrder(page);

    // 3. Open My account → Invoices
    await page.goto('/account/invoices');
    const invoiceRows = page.getByRole('row').filter({ hasText: /INV-/ });
    const ours = invoiceRows.filter({ hasText: invoiceNumber });
    await expect(ours).toBeVisible();
    // The invoice table shows the server date (UTC).
    const today = new Date().toISOString().slice(0, 10);
    await expect(ours).toContainText(street);
    await expect(ours).toContainText(today);
    expect(cartTotal).toBe(money(product.price));
    await expect(ours).toContainText(cartTotal);
    // "At the top": only invoices created today (e.g. by another student at the same moment)
    // may be listed above ours; every older invoice must be below it.
    const texts = await invoiceRows.allInnerTexts();
    const index = texts.findIndex((t) => t.includes(invoiceNumber));
    expect(index).toBeGreaterThanOrEqual(0);
    for (const above of texts.slice(0, index)) {
      expect(above, 'only invoices from today may be listed above the new one').toContain(today);
    }
  });

  for (const method of PAYMENT_METHODS) {
    test(`7.2 Guest order succeeds with ${method.label}`, async ({ page, request }, testInfo) => {
      // 1. Reach the Payment step as a unique guest and enter valid payment data
      await reachPaymentAsGuest(page, request, testInfo);
      await paymentControls(page).method.selectOption(method.value);
      await method.fill(page);

      // 2. Confirm twice and check the invoice number and the empty cart
      const invoiceNumber = await confirmOrder(page);
      expect(invoiceNumber).toMatch(/^INV-\d+$/);
    });
  }
});
