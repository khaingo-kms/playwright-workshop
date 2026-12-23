// SCRUM-101 demo (happy path) – AC2 and AC3: guest checkout with Cash on Delivery.
// Plan: specs/toolshop-checkout-demo-test-plan.md, scenarios 2.1 and 3.1.
// TC-3.1 places one real order on the shared Toolshop; it is the only test of the demo that does.
import { tc } from '../../../../../shared/config/tags.config';
import { test, expect } from '../../../fixtures/toolshop.fixture';
import { MESSAGES } from '../../../models/checkout-messages.const';

test.describe('AC2–AC3 – Guest Checkout (SCRUM-101 demo)', {
  tag: ['@toolshop', '@UI', '@orders', '@SCRUM-101'],
  annotation: [{ type: 'jira', description: 'SCRUM-101' }, { type: 'ac', description: 'AC2, AC3, BR1, BR3' }],
}, () => {
  test('TC-2.1: A guest reaches the Payment step with an auto-filled billing address', tc('TC-2.1', { tier: '@smoke' }), async ({ ui, checkout, catalogue, guest }) => {
    // Arrange
    const [product] = await catalogue.inStock();
    await checkout.addToCart(product, 1, 1);
    await checkout.openCart();
    await checkout.proceedFromCart();

    // Act
    await checkout.continueAsGuest(guest);

    // Assert
    const guestStep = ui.toolshop.guestStepPage.elements;
    await expect(guestStep.confirmationText(guest)).toBeVisible();
    await expect(guestStep.proceedButton()).toBeVisible();

    // Act
    await checkout.proceedAsGuestToBilling();
    await checkout.fillBillingAddress();

    // Assert
    const billing = ui.toolshop.billingAddressPage.elements;
    await expect(billing.streetInput()).not.toHaveValue('');
    await expect(billing.cityInput()).not.toHaveValue('');
    await expect(billing.stateInput()).not.toHaveValue('');
    await expect(billing.proceedButton()).toBeEnabled();

    // Act
    await checkout.proceedToPayment();

    // Assert
    await expect(ui.toolshop.paymentPage.elements.paymentHeading()).toBeVisible();
  });

  test('TC-3.1: Paying with Cash on Delivery confirms the order with an invoice number', tc('TC-3.1', { tier: '@smoke' }), async ({ ui, checkout, catalogue, guest }) => {
    // Arrange
    const [product] = await catalogue.inStock();
    await checkout.reachPaymentAsGuest(product, guest);
    const payment = ui.toolshop.paymentPage;

    // Act
    await checkout.payWith('cash-on-delivery');
    await payment.confirm();

    // Assert
    await expect(payment.elements.successMessageText()).toHaveText(MESSAGES.paymentSuccess);

    // Act
    await payment.confirm();

    // Assert
    await expect(payment.elements.orderConfirmationText()).toHaveText(MESSAGES.invoice);
    expect(await payment.readInvoiceNumber()).toMatch(MESSAGES.invoiceNumber);
    await expect(payment.header.elements.cartBadge()).toBeHidden();
  });
});
