// spec: specs/toolshop-checkout-test-plan.md (AC5 – Bank Transfer validation: 6.6–6.8)
import { tc } from '../../../../../shared/config/tags.config';
import { test } from '../../../fixtures/toolshop.fixture';
import { PAYMENT_ERRORS as E } from '../../../models/checkout-messages.const';
import { createBankTransfer } from '../../../models/payment.template';

const valid = createBankTransfer();

test.describe(
  'AC5 – Bank Transfer validation (Step 4)',
  {
    tag: ['@toolshop', '@UI', '@payment', '@SCRUM-102'],
    annotation: [
      { type: 'jira', description: 'SCRUM-102' },
      { type: 'ac', description: 'AC5' },
    ],
  },
  () => {
    test.beforeEach(async ({ ui, checkout, catalogue, guest }) => {
      // Arrange: a guest on the Payment step with valid bank details entered
      const [product] = await catalogue.inStock();
      await checkout.reachPaymentAsGuest(product, guest);
      await ui.toolshop.paymentPage.chooseMethod('bank-transfer');
      await checkout.fillBankTransfer();
    });

    test('TC-6.6: Bank Transfer bank name validation', tc('TC-6.6'), async ({ checkout }) => {
      // Act + Assert
      for (const value of ['', 'Bank 123', 'Bank@#']) await checkout.expectFieldRejected('Bank Name', value, E.bankName);
      await checkout.expectFieldAccepted('Bank Name', valid.bankName, E.bankName);
    });

    test('TC-6.7: Bank Transfer account name validation', tc('TC-6.7'), async ({ checkout }) => {
      // Act + Assert
      for (const value of ['', 'Guest@#']) await checkout.expectFieldRejected('Account Name', value, E.accountName);
      await checkout.expectFieldAccepted('Account Name', valid.accountName, E.accountName);
    });

    test('TC-6.8: Bank Transfer account number validation', tc('TC-6.8'), async ({ checkout }) => {
      // Act + Assert
      for (const value of ['', 'abc123', '12-34 56']) await checkout.expectFieldRejected('Account Number', value, E.accountNumber);
      await checkout.expectFieldAccepted('Account Number', valid.accountNumber, E.accountNumber);
    });
  },
);
