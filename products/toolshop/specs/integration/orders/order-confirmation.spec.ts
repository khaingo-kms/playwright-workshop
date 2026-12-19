// spec: specs/toolshop-checkout-test-plan.md (AC6 – Order Confirmation)
// Integration: the whole journey across the order → invoice boundary. Every test places a real order.
import { tc } from '../../../../../shared/config/tags.config';
import { test, expect } from '../../../fixtures/toolshop.fixture';
import { money } from '../../../helpers/price.helper';
import { MESSAGES, PAYMENT_METHODS } from '../../../models/checkout-messages.const';

test.describe(
  'AC6 – Order Confirmation',
  {
    tag: ['@toolshop', '@UI', '@orders', '@SCRUM-102'],
    annotation: [
      { type: 'jira', description: 'SCRUM-102' },
      { type: 'ac', description: 'AC6, BR7' },
    ],
  },
  () => {
    test('TC-7.1: Logged-in customer order appears in My account → Invoices', tc('TC-7.1', { tags: ['@auth'] }), async ({ ui, checkout, catalogue, customer }) => {
      // Arrange: `customer` is a different demo account per browser, so parallel runs do not race
      // for the top row of the same invoice list.
      const [product] = await catalogue.inStock();
      await checkout.addToCart(product, 1, 1);
      await checkout.openCart();
      // The invoice must show the total the customer saw in the cart.
      const cartTotal = await ui.toolshop.cartPage.readTotal();
      await checkout.proceedFromCart();
      await checkout.signInOnStep2(customer);
      await checkout.proceedAsCustomerToBilling();
      // The customer's profile pre-fills part of the address asynchronously: the flow waits for it.
      await checkout.fillBillingAddress({ prefilled: true });
      const street = await ui.toolshop.billingAddressPage.elements.streetInput().inputValue();
      await checkout.proceedToPayment();
      await ui.toolshop.paymentPage.chooseMethod('credit-card');
      await checkout.fillCreditCard({ holder: customer.name });

      // Act: confirm twice (payment, then order); also checks that the cart badge disappears
      const invoiceNumber = await checkout.confirmOrder();
      await ui.toolshop.invoicesPage.open();

      // Assert
      const invoices = ui.toolshop.invoicesPage;
      const ours = invoices.elements.invoiceRow(invoiceNumber);
      await expect(ours).toBeVisible();
      // The invoice table shows the server date (UTC).
      const today = new Date().toISOString().slice(0, 10);
      await expect(ours).toContainText(street);
      await expect(ours).toContainText(today);
      expect(cartTotal).toBe(money(product.price));
      await expect(ours).toContainText(cartTotal);
      // "At the top": only invoices created today (e.g. by another student at the same moment)
      // may be listed above ours; every older invoice must be below it.
      const rows = await invoices.readRows();
      const index = rows.findIndex((t) => t.includes(invoiceNumber));
      expect(index).toBeGreaterThanOrEqual(0);
      for (const above of rows.slice(0, index)) {
        expect(above, 'only invoices from today may be listed above the new one').toContain(today);
      }
    });

    for (const [i, method] of PAYMENT_METHODS.entries()) {
      const id = `TC-7.2.${i + 1}`;
      test(`${id}: Guest order succeeds with ${method.label}`, tc(id), async ({ checkout, catalogue, guest }) => {
        // Arrange
        const [product] = await catalogue.inStock();
        await checkout.reachPaymentAsGuest(product, guest);
        await checkout.payWith(method.value);

        // Act
        const invoiceNumber = await checkout.confirmOrder();

        // Assert (confirmOrder also checks the message and the empty cart)
        expect(invoiceNumber).toMatch(MESSAGES.invoiceNumber);
      });
    }
  },
);
