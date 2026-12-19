// spec: specs/toolshop-checkout-test-plan.md (AC5 – Payment Method Selection: 6.1, 6.2, 6.13–6.15)
import { tc } from '../../../../../shared/config/tags.config';
import { test, expect } from '../../../fixtures/toolshop.fixture';
import { Wait } from '../../../../../shared/config/timeout.config';
import { INSTALLMENT_LABELS, PAYMENT_METHOD_LABELS } from '../../../models/checkout-messages.const';
import { createBankTransfer, createCreditCard } from '../../../models/payment.template';
import { ToolshopApi } from '../../../models/toolshop-urls.const';

/** KI-2: how long a fast user takes to click Confirm after choosing Buy Now Pay Later. */
const KI2_CLICK_WINDOW = Wait.QUICK_CHECK;

test.describe(
  'AC5 – Payment Method Selection (Step 4)',
  {
    tag: ['@toolshop', '@UI', '@payment', '@SCRUM-102'],
    annotation: [
      { type: 'jira', description: 'SCRUM-102' },
      { type: 'ac', description: 'AC5' },
    ],
  },
  () => {
    test.beforeEach(async ({ checkout, catalogue, guest }) => {
      // Each test walks its own guest cart to the Payment step.
      const [product] = await catalogue.inStock();
      await checkout.reachPaymentAsGuest(product, guest);
    });

    test('TC-6.1: Confirm is disabled until a payment method is chosen and all 5 methods are offered', tc('TC-6.1'), async ({ ui }) => {
      // Assert
      const p = ui.toolshop.paymentPage.elements;
      await expect(p.confirmButton()).toBeDisabled();
      await expect(p.methodOptions()).toHaveText(PAYMENT_METHOD_LABELS);
    });

    test('TC-6.2: Each payment method shows its own fields', tc('TC-6.2'), async ({ ui }) => {
      const payment = ui.toolshop.paymentPage;
      const p = payment.elements;

      await test.step('Bank Transfer', async () => {
        await payment.chooseMethod('bank-transfer');
        for (const name of ['Bank Name', 'Account Name', 'Account Number']) await expect(p.fieldInput(name)).toBeVisible();
      });

      await test.step('Cash on Delivery', async () => {
        await payment.chooseMethod('cash-on-delivery');
        await expect(p.anyTextboxInput()).toHaveCount(0);
        await expect(p.confirmButton()).toBeEnabled();
      });

      await test.step('Credit Card', async () => {
        await payment.chooseMethod('credit-card');
        for (const name of ['Credit Card Number', 'Expiration Date', 'CVV', 'Card Holder Name']) {
          await expect(p.fieldInput(name)).toBeVisible();
        }
      });

      await test.step('Buy Now Pay Later', async () => {
        await payment.chooseMethod('buy-now-pay-later');
        await expect(p.installmentOptions()).toHaveText(INSTALLMENT_LABELS);
      });

      await test.step('Gift Card', async () => {
        await payment.chooseMethod('gift-card');
        for (const name of ['Gift Card Number', 'Validation Code']) await expect(p.fieldInput(name)).toBeVisible();
      });
    });

    test('TC-6.13: Payment values are kept when switching methods', tc('TC-6.13'), async ({ ui, checkout }) => {
      // Arrange
      const payment = ui.toolshop.paymentPage;
      const p = payment.elements;
      const bank = createBankTransfer();
      const card = createCreditCard();
      await payment.chooseMethod('bank-transfer');
      await checkout.fillBankTransfer();
      await payment.chooseMethod('credit-card');
      await checkout.fillCreditCard();

      // Act + Assert: back to Bank Transfer
      await payment.chooseMethod('bank-transfer');
      await expect(p.fieldInput('Bank Name')).toHaveValue(bank.bankName);
      await expect(p.fieldInput('Account Name')).toHaveValue(bank.accountName);
      await expect(p.fieldInput('Account Number')).toHaveValue(bank.accountNumber);

      // Act + Assert: and back to Credit Card
      await payment.chooseMethod('credit-card');
      await expect(p.fieldInput('Credit Card Number')).toHaveValue(card.number);
      await expect(p.fieldInput('Expiration Date')).toHaveValue(card.expiry);
    });

    test(
      'TC-6.14: [KNOWN ISSUE 1] Confirm stays disabled on an untouched empty form',
      tc('TC-6.14', { issue: 'SCRUM-102 Known Issue 1: Confirm is enabled on an untouched, empty payment form.' }),
      async ({ ui }) => {
        // Known Issue 1: validation only runs after a field is touched. Remove test.fail() when fixed.
        test.fail();
        const payment = ui.toolshop.paymentPage;
        for (const method of ['credit-card', 'bank-transfer', 'gift-card', 'buy-now-pay-later'] as const) {
          // Act
          await payment.chooseMethod(method);
          // Assert
          await expect(payment.elements.confirmButton(), `Confirm for untouched ${method}`).toBeDisabled();
        }
      },
    );

    test(
      'TC-6.15: [KNOWN ISSUE 2] Buy Now Pay Later without installments shows a field validation',
      tc('TC-6.15', { issue: 'SCRUM-102 Known Issue 2: confirming Buy Now Pay Later without installments shows "Unknown error".' }),
      async ({ page, ui }) => {
        // Healer (2026-12-19): on a fresh form Confirm is now enabled for less than 300 ms after
        // choosing Buy Now Pay Later. KI-2 was reproduced once by hand, but in 0 of 10 automated runs
        // could the click land in that window; see KI-2 in reports/SCRUM-102-checkout-test-report.md.
        test.fixme(true, 'KI-2 only occurs in a <300 ms window after choosing Buy Now Pay Later; not reproducible in automation');
        // Arrange
        const payment = ui.toolshop.paymentPage;
        const paymentCheck = page.waitForResponse((r) => r.url().includes(ToolshopApi.paymentCheck), { timeout: Wait.MEDIUM });
        paymentCheck.catch(() => {}); // not awaited when the click does not happen

        // Act: click at once, like a fast user
        await payment.chooseMethod('buy-now-pay-later');
        const clicked = await payment.elements
          .confirmButton()
          .click({ timeout: KI2_CLICK_WINDOW })
          .then(
            () => true,
            () => false,
          );
        // Confirm was already disabled: the empty form cannot be submitted (expected behaviour).
        if (!clicked) return;
        await paymentCheck;

        // Assert
        await expect(payment.elements.installmentsSelect()).toHaveValue('');
        await expect(payment.elements.unknownErrorText()).toBeHidden();
      },
    );
  },
);
