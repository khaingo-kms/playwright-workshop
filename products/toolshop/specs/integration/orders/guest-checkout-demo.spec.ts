// spec: specs/toolshop-checkout-demo-test-plan.md (SCRUM-101 AC2, AC3 – demo, happy path)
// seed: products/toolshop/seed.spec.ts
// Only TC-3.1 places an order (demo limit: at most 1 order per run).
import { tc } from '../../../../../shared/config/tags.config';
import { test, expect } from '../../../fixtures/toolshop.fixture';
import { MESSAGES } from '../../../models/checkout-messages.const';

test.describe(
  'SCRUM-101 AC2/AC3 – Guest Checkout and Order (demo)',
  {
    tag: ['@toolshop', '@UI', '@orders', '@SCRUM-101'],
    annotation: [
      { type: 'jira', description: 'SCRUM-101' },
      { type: 'ac', description: 'AC2, AC3' },
    ],
  },
  () => {
    test('TC-2.1: Guest continues to the Payment step with a looked-up billing address', tc('TC-2.1', { tier: '@smoke' }), async ({ ui, checkout, catalogue, guest }) => {
      // Arrange
      // 1. Add an in-stock product, open the cart and click "Proceed to checkout"
      const [product] = await catalogue.inStock();
      await checkout.addToCart(product, 1, 1);
      await checkout.openCart();
      await checkout.proceedFromCart();

      // Act
      // 2. Continue as Guest with a unique email, Gina Guest
      await checkout.continueAsGuest(guest);
      await expect(ui.toolshop.guestStepPage.elements.proceedButton()).toBeVisible();
      // 3. Proceed, select Netherlands, enter 1011AB and 1 (the flow waits for the lookup)
      await checkout.proceedAsGuestToBilling();
      await checkout.fillBillingAddress();

      // Assert
      const billing = ui.toolshop.billingAddressPage.elements;
      for (const field of [billing.streetInput(), billing.cityInput(), billing.stateInput()]) {
        await expect(field).not.toHaveValue('');
      }
      await expect(billing.proceedButton()).toBeEnabled();
      // 4. Click "Proceed to checkout"
      await checkout.proceedToPayment();
      await expect(ui.toolshop.paymentPage.elements.methodSelect()).toBeVisible();
    });

    test('TC-3.1: Guest pays with Cash on Delivery and receives an invoice number', tc('TC-3.1', { tier: '@smoke' }), async ({ ui, checkout, catalogue, guest }) => {
      // Arrange
      // 1. Reach the Payment step as a unique guest with one in-stock product
      const [product] = await catalogue.inStock();
      await checkout.reachPaymentAsGuest(product, guest);

      // Act
      // 2. Choose "Cash on Delivery" and click "Confirm"; 3. click "Confirm" again
      await checkout.payWith('cash-on-delivery');
      const invoiceNumber = await checkout.confirmOrder();

      // Assert (confirmOrder also checks "Payment was successful", the thank-you text and the badge)
      expect(invoiceNumber).toMatch(MESSAGES.invoiceNumber);
      await expect(ui.toolshop.paymentPage.elements.orderConfirmationText()).toHaveText(MESSAGES.invoice);
    });
  },
);
