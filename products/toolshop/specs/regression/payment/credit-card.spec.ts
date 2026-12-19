// spec: specs/toolshop-checkout-test-plan.md (AC5 – Credit Card validation: 6.3–6.5)
import { tc } from '../../../../../shared/config/tags.config';
import { test } from '../../../fixtures/toolshop.fixture';
import { PAYMENT_ERRORS as E } from '../../../models/checkout-messages.const';
import { createCreditCard } from '../../../models/payment.template';

const valid = createCreditCard();

test.describe(
  'AC5 – Credit Card validation (Step 4)',
  {
    tag: ['@toolshop', '@UI', '@payment', '@SCRUM-102'],
    annotation: [
      { type: 'jira', description: 'SCRUM-102' },
      { type: 'ac', description: 'AC5' },
    ],
  },
  () => {
    test.beforeEach(async ({ ui, checkout, catalogue, guest }) => {
      // Arrange: a guest on the Payment step with a valid credit card entered
      const [product] = await catalogue.inStock();
      await checkout.reachPaymentAsGuest(product, guest);
      await ui.toolshop.paymentPage.chooseMethod('credit-card');
      await checkout.fillCreditCard();
    });

    test('TC-6.3: Credit Card number in a wrong format is rejected', tc('TC-6.3'), async ({ checkout }) => {
      // Act + Assert: hyphens are required (0000-0000-0000-0000)
      await checkout.expectFieldRejected('Credit Card Number', '1234567812345678', E.cardNumber);
      await checkout.expectFieldAccepted('Credit Card Number', valid.number, E.cardNumber);
    });

    test('TC-6.4: Credit Card expiration date validation', tc('TC-6.4'), async ({ checkout }) => {
      // Act + Assert
      await checkout.expectFieldRejected('Expiration Date', '13/2020', E.dateFormat);
      await checkout.expectFieldRejected('Expiration Date', '12/2020', E.datePast);
      await checkout.expectFieldAccepted('Expiration Date', valid.expiry, E.datePast);
    });

    test('TC-6.5: Credit Card CVV must be 3 or 4 digits', tc('TC-6.5'), async ({ checkout }) => {
      // Act + Assert
      for (const cvv of ['abc', '12', '12345']) await checkout.expectFieldRejected('CVV', cvv, E.cvv);
      // Boundaries: 3 and 4 digits are valid
      await checkout.expectFieldAccepted('CVV', '123', E.cvv);
      await checkout.expectFieldAccepted('CVV', '1234', E.cvv);
    });
  },
);
