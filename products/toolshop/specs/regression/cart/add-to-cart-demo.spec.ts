// SCRUM-101 demo (happy path) – AC1: add an in-stock product to the cart.
// Plan: specs/toolshop-checkout-demo-test-plan.md, scenario 1.1. Places no order.
import { tc } from '../../../../../shared/config/tags.config';
import { test, expect } from '../../../fixtures/toolshop.fixture';
import { lineTotal, money } from '../../../helpers/price.helper';
import { MESSAGES } from '../../../models/checkout-messages.const';

test.describe('AC1 – Add Product to Cart (SCRUM-101 demo)', {
  tag: ['@toolshop', '@UI', '@cart', '@SCRUM-101'],
  annotation: [{ type: 'jira', description: 'SCRUM-101' }, { type: 'ac', description: 'AC1, BR2' }],
}, () => {
  test('TC-1.1: Adding an in-stock product shows the toast, badge 1 and the product in the cart', tc('TC-1.1', { tier: '@smoke' }), async ({ ui, checkout, catalogue }) => {
    // Arrange
    const [product] = await catalogue.inStock();
    await checkout.openProduct(product);

    // Act
    await ui.toolshop.productPage.addToCart();

    // Assert
    await checkout.expectToast(MESSAGES.added);
    await checkout.expectCartBadge('1');

    // Act
    await checkout.openCart();

    // Assert
    const cart = ui.toolshop.cartPage.elements;
    await expect(cart.productRow(product.name)).toBeVisible();
    await expect(cart.rowQuantityInput(product.name)).toHaveValue('1');
    await expect(cart.cartTotalText()).toHaveText(money(lineTotal(product.price, 1)));
  });
});
