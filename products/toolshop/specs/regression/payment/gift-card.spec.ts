// spec: specs/toolshop-checkout-test-plan.md (AC5 – Gift Card validation: 6.9–6.12)
import { tc } from '../../../../../shared/config/tags.config';
import { test } from '../../../fixtures/toolshop.fixture';
import { PAYMENT_ERRORS as E } from '../../../models/checkout-messages.const';
import { createGiftCard } from '../../../models/payment.template';

const valid = createGiftCard();

test.describe(
  'AC5 – Gift Card validation (Step 4)',
  {
    tag: ['@toolshop', '@UI', '@payment', '@SCRUM-102'],
    annotation: [
      { type: 'jira', description: 'SCRUM-102' },
      { type: 'ac', description: 'AC5' },
    ],
  },
  () => {
    test.beforeEach(async ({ ui, checkout, catalogue, guest }) => {
      // Arrange: a guest on the Payment step with Gift Card chosen
      const [product] = await catalogue.inStock();
      await checkout.reachPaymentAsGuest(product, guest);
      await ui.toolshop.paymentPage.chooseMethod('gift-card');
    });

    test('TC-6.9: Gift Card number validation and 16-character boundary', tc('TC-6.9'), async ({ ui, checkout }) => {
      // Arrange
      await ui.toolshop.paymentPage.fillField('Validation Code', valid.validationCode);

      // Act + Assert
      for (const value of ['', '12', '1234-5678', 'ABC 123', 'A'.repeat(15)]) {
        await checkout.expectFieldRejected('Gift Card Number', value, E.giftCardNumber);
      }
      // Boundary: exactly 16 letters/digits
      await checkout.expectFieldAccepted('Gift Card Number', valid.number, E.giftCardNumber);
    });

    test(
      'TC-6.10: [DEFECT DEF-02] Gift Card number of 25 characters shows an error',
      tc('TC-6.10', { issue: 'DEF-02: maxlength=16 silently cuts a 25-character gift card number instead of showing the AC5 error.' }),
      async ({ ui, checkout }) => {
        // DEF-02: remove test.fail() once over-long input is reported as AC5 requires.
        test.fail();
        // Arrange
        await ui.toolshop.paymentPage.fillField('Validation Code', valid.validationCode);
        // Act + Assert
        await checkout.expectFieldRejected('Gift Card Number', 'A'.repeat(25), E.giftCardNumber);
      },
    );

    test('TC-6.11: Gift Card validation code validation and 4-character boundary', tc('TC-6.11'), async ({ ui, checkout }) => {
      // Arrange
      await ui.toolshop.paymentPage.fillField('Gift Card Number', valid.number);

      // Act + Assert
      for (const value of ['', '12', '12-3']) await checkout.expectFieldRejected('Validation Code', value, E.validationCode);
      // Boundary: exactly 4 letters/digits
      await checkout.expectFieldAccepted('Validation Code', valid.validationCode, E.validationCode);
    });

    test(
      'TC-6.12: [DEFECT DEF-02] Validation code of 5 characters shows an error',
      tc('TC-6.12', { issue: 'DEF-02: maxlength=4 silently cuts validation code "12345" to "1234" instead of showing the AC5 error.' }),
      async ({ ui, checkout }) => {
        // DEF-02: remove test.fail() once over-long input is reported as AC5 requires.
        test.fail();
        // Arrange
        await ui.toolshop.paymentPage.fillField('Gift Card Number', valid.number);
        // Act + Assert
        await checkout.expectFieldRejected('Validation Code', '12345', E.validationCode);
      },
    );
  },
);
