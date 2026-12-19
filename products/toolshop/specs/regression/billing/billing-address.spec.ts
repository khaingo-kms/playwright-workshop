// spec: specs/toolshop-checkout-test-plan.md (AC4 – Billing Address)
import { tc } from '../../../../../shared/config/tags.config';
import { test, expect } from '../../../fixtures/toolshop.fixture';

test.describe(
  'AC4 – Billing Address (Step 3)',
  {
    tag: ['@toolshop', '@UI', '@billing', '@SCRUM-102'],
    annotation: [
      { type: 'jira', description: 'SCRUM-102' },
      { type: 'ac', description: 'AC4, BR5' },
    ],
  },
  () => {
    test.beforeEach(async ({ checkout, catalogue, guest }) => {
      // A new guest starts with an empty address, so every test controls the field values.
      const [product] = await catalogue.inStock();
      await checkout.reachBillingAsGuest(product, guest);
    });

    test('TC-5.1: Billing step shows all fields and the lookup hint', tc('TC-5.1'), async ({ ui }) => {
      // Arrange
      const b = ui.toolshop.billingAddressPage.elements;

      // Assert
      for (const field of b.addressFields()) await expect(field).toBeVisible();
      await expect(b.lookupHintText()).toBeVisible();
      await expect(b.proceedButton()).toBeDisabled();
      // AC4: no inline error message is shown
      await expect(b.inlineErrorAlert()).toHaveCount(0);
    });

    test('TC-5.2: Postcode lookup fills Street, City and State', tc('TC-5.2'), async ({ ui, checkout }) => {
      // Act: the flow waits for the lookup and checks Street, City and State are filled
      await checkout.fillBillingAddress();

      // Assert
      await expect(ui.toolshop.billingAddressPage.elements.proceedButton()).toBeEnabled();
    });

    test('TC-5.3: Proceed is disabled while any mandatory field is empty', tc('TC-5.3'), async ({ ui, checkout }) => {
      // Arrange
      await checkout.fillBillingAddress();
      const b = ui.toolshop.billingAddressPage.elements;

      // Act + Assert: clear each mandatory text field in turn
      for (const [name, field] of Object.entries(b.mandatoryTextInputs())) {
        await test.step(`${name} empty`, async () => {
          const value = await field.inputValue();
          await field.fill('');
          await expect(b.proceedButton()).toBeDisabled();
          await expect(b.inlineErrorAlert()).toHaveCount(0);
          await field.fill(value);
          await expect(b.proceedButton()).toBeEnabled();
        });
      }
    });

    test(
      'TC-5.4: [DEFECT DEF-01] Street is optional',
      tc('TC-5.4', { issue: 'DEF-01: Street is required by the form although AC4 / BR5 say it is optional.' }),
      async ({ ui, checkout }) => {
        // DEF-01: remove test.fail() once Street is optional again.
        test.fail();
        // Arrange
        await checkout.fillBillingAddress();
        const billing = ui.toolshop.billingAddressPage;

        // Act
        await billing.clearStreet();

        // Assert (BR5: Street is optional)
        await expect(billing.elements.proceedButton()).toBeEnabled();
      },
    );

    test('TC-5.5: Valid billing address proceeds to the Payment step', tc('TC-5.5', { tier: '@smoke' }), async ({ ui, checkout }) => {
      // Act
      await checkout.fillBillingAddress();
      await checkout.proceedToPayment();

      // Assert
      await expect(ui.toolshop.paymentPage.elements.methodSelect()).toBeVisible();
    });
  },
);
