// spec: specs/toolshop-checkout-test-plan.md (AC4 – Billing Address)
// seed: tests/seed.spec.ts
import { test, expect } from './support/fixtures';
import { attachScreenshotOnFailure, billingFields, fillBillingAddress, proceedToPayment, reachBillingAsGuest } from './support/checkout';

test.describe('AC4 – Billing Address (Step 3)', () => {
  test.beforeEach(async ({ page, request }, testInfo) => {
    // A unique guest starts with an empty address, so every test controls the field values.
    await reachBillingAsGuest(page, request, testInfo);
  });

  test.afterEach(async ({ page }, testInfo) => {
    await attachScreenshotOnFailure(page, testInfo);
  });

  test('5.1 Billing step shows all fields and the lookup hint', async ({ page }) => {
    // 1. Check the fields, the hint and the disabled Proceed button
    const f = billingFields(page);
    for (const field of [f.country, f.postalCode, f.houseNumber, f.street, f.city, f.state]) {
      await expect(field).toBeVisible();
    }
    await expect(
      page.getByText('Enter country, postal code and house number. We will fill in the rest automatically.'),
    ).toBeVisible();
    await expect(f.proceed).toBeDisabled();
    // AC4: no inline error message is shown
    await expect(page.locator('.alert-danger')).toHaveCount(0);
  });

  test('5.2 Postcode lookup fills Street, City and State', async ({ page }) => {
    // 1. Select Country, enter Postal code and House number
    await fillBillingAddress(page);
    await expect(billingFields(page).proceed).toBeEnabled();
  });

  test('5.3 Proceed is disabled while any mandatory field is empty', async ({ page }) => {
    // 1. Fill a valid address, then clear each mandatory text field in turn
    await fillBillingAddress(page);
    const f = billingFields(page);
    const mandatory = { 'Postal code': f.postalCode, 'House number': f.houseNumber, City: f.city, State: f.state };
    for (const [name, field] of Object.entries(mandatory)) {
      await test.step(`${name} empty`, async () => {
        const value = await field.inputValue();
        await field.fill('');
        await expect(f.proceed).toBeDisabled();
        await expect(page.locator('.alert-danger')).toHaveCount(0);
        await field.fill(value);
        await expect(f.proceed).toBeEnabled();
      });
    }
  });

  test('5.4 [DEFECT DEF-01] Street is optional', async ({ page }) => {
    test.info().annotations.push({
      type: 'issue',
      description: 'DEF-01: Street is required by the form although AC4 / BR5 say it is optional.',
    });
    // DEF-01: remove test.fail() once Street is optional again.
    test.fail();
    // 1. Fill a valid address and clear only Street
    await fillBillingAddress(page);
    const f = billingFields(page);
    await f.street.fill('');
    await f.street.blur();
    // BR5: Country, Postal code, House number, City and State are mandatory; Street is optional.
    await expect(f.proceed).toBeEnabled();
  });

  test('5.5 Valid billing address proceeds to the Payment step', async ({ page }) => {
    // 1. Fill a valid address and click "Proceed to checkout"
    await fillBillingAddress(page);
    await proceedToPayment(page);
    await expect(page.getByRole('combobox', { name: 'Payment Method' })).toBeVisible();
  });
});
