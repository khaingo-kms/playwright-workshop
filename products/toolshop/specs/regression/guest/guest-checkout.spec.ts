// spec: specs/toolshop-checkout-test-plan.md (AC3a – Guest Checkout)
import { tc } from '../../../../../shared/config/tags.config';
import { test, expect } from '../../../fixtures/toolshop.fixture';
import { MESSAGES } from '../../../models/checkout-messages.const';

test.describe(
  'AC3a – Guest Checkout (Step 2)',
  {
    tag: ['@toolshop', '@UI', '@guest', '@SCRUM-102'],
    annotation: [
      { type: 'jira', description: 'SCRUM-102' },
      { type: 'ac', description: 'AC3a' },
    ],
  },
  () => {
    test.beforeEach(async ({ checkout, catalogue }) => {
      // Each test reaches step 2 with its own cart item.
      const [product] = await catalogue.inStock();
      await checkout.addToCart(product, 1, 1);
      await checkout.openCart();
      await checkout.proceedFromCart();
    });

    test('TC-4.1: Continue as Guest tab shows its form', tc('TC-4.1'), async ({ ui }) => {
      // Arrange
      const guestStep = ui.toolshop.guestStepPage;

      // Act
      await guestStep.openTab();

      // Assert
      const g = guestStep.elements;
      await expect(g.hintText()).toBeVisible();
      for (const field of [g.emailInput(), g.firstNameInput(), g.lastNameInput()]) await expect(field).toBeVisible();
      await expect(g.firstNameLabel()).toBeVisible();
      await expect(g.lastNameLabel()).toBeVisible();
      await expect(g.submitButton()).toBeVisible();
    });

    test('TC-4.2: Empty guest form shows the required-field errors', tc('TC-4.2'), async ({ ui }) => {
      // Arrange
      const guestStep = ui.toolshop.guestStepPage;
      await guestStep.openTab();

      // Act
      await guestStep.submit({});

      // Assert
      const g = guestStep.elements;
      await expect(g.emailErrorText()).toHaveText(MESSAGES.guestEmailRequired);
      await expect(g.firstNameErrorText()).toHaveText(MESSAGES.guestFirstNameRequired);
      await expect(g.lastNameErrorText()).toHaveText(MESSAGES.guestLastNameRequired);
      await expect(g.anyConfirmationText()).toBeHidden();
      await expect(g.emailInput()).toBeVisible();
    });

    test('TC-4.3: Invalid guest email shows a format error', tc('TC-4.3'), async ({ ui, guest }) => {
      // Arrange
      const guestStep = ui.toolshop.guestStepPage;
      await guestStep.openTab();

      // Act
      await guestStep.submit({ ...guest, email: 'not-an-email' });

      // Assert
      await expect(guestStep.elements.emailErrorText()).toHaveText(MESSAGES.guestEmailInvalid);
      await expect(guestStep.elements.anyConfirmationText()).toBeHidden();
    });

    test('TC-4.4: Valid guest data continues with an empty billing address', tc('TC-4.4'), async ({ ui, checkout, guest }) => {
      // Act
      await checkout.continueAsGuest(guest);
      await expect(ui.toolshop.guestStepPage.elements.proceedButton()).toBeVisible();
      await checkout.proceedAsGuestToBilling();

      // Assert: a new guest's billing address starts empty
      for (const field of ui.toolshop.billingAddressPage.elements.addressFields()) await expect(field).toHaveValue('');
    });

    test('TC-4.5: Guest completes the order and receives an invoice number', tc('TC-4.5', { tier: '@smoke' }), async ({ checkout, guest }) => {
      // Arrange
      await checkout.continueAsGuest(guest);
      await checkout.proceedAsGuestToBilling();
      await checkout.fillBillingAddress();
      await checkout.proceedToPayment();
      await checkout.payWith('cash-on-delivery');

      // Act
      const invoiceNumber = await checkout.confirmOrder();

      // Assert
      expect(invoiceNumber).toMatch(MESSAGES.invoiceNumber);
    });
  },
);
