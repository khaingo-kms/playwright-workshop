// spec: specs/toolshop-checkout-test-plan.md (AC2 – Cart Review & Update)
import { tc } from '../../../../../shared/config/tags.config';
import { test, expect } from '../../../fixtures/toolshop.fixture';
import { lineTotal, money } from '../../../helpers/price.helper';
import { CART_COLUMNS, MESSAGES } from '../../../models/checkout-messages.const';
import { UrlPatterns } from '../../../models/toolshop-urls.const';

test.describe(
  'AC2 – Cart Review & Update (Step 1)',
  {
    tag: ['@toolshop', '@UI', '@cart', '@SCRUM-102'],
    annotation: [
      { type: 'jira', description: 'SCRUM-102' },
      { type: 'ac', description: 'AC2, BR2, BR3, BR4' },
    ],
  },
  () => {
    test('TC-2.1: Cart shows item, quantity, price and line totals with the correct cart total', tc('TC-2.1', { tier: '@smoke' }), async ({ ui, checkout, catalogue }) => {
      // Arrange
      const [a, b] = await catalogue.inStock(2);
      await checkout.addToCart(a, 2, 2);
      await checkout.addToCart(b, 1, 3);
      const { elements: cart } = ui.toolshop.cartPage;

      // Act
      await checkout.openCart();

      // Assert
      for (const header of CART_COLUMNS) await expect(cart.columnHeader(header)).toBeVisible();
      await expect(cart.rowTitleText(a.name)).toContainText(a.name);
      await expect(cart.rowQuantityInput(a.name)).toHaveValue('2');
      await expect(cart.rowUnitPriceText(a.name)).toHaveText(money(a.price));
      await expect(cart.rowLineTotalText(a.name)).toHaveText(money(lineTotal(a.price, 2)));
      await expect(cart.rowQuantityInput(b.name)).toHaveValue('1');
      await expect(cart.rowUnitPriceText(b.name)).toHaveText(money(b.price));
      await expect(cart.rowLineTotalText(b.name)).toHaveText(money(lineTotal(b.price, 1)));
      // BR4: total = sum of line totals, rounded to 2 decimals
      await expect(cart.cartTotalText()).toHaveText(money(lineTotal(a.price, 2) + lineTotal(b.price, 1)));
      await expect(cart.continueShoppingButton()).toBeVisible();
      await expect(cart.proceedButton()).toBeVisible();
    });

    test('TC-2.2: Changing a quantity updates line total, cart total and badge', tc('TC-2.2'), async ({ ui, checkout, catalogue }) => {
      // Arrange
      const [product] = await catalogue.inStock();
      const cartPage = ui.toolshop.cartPage;
      await checkout.addToCart(product, 1, 1);
      await checkout.openCart();
      await expect(cartPage.elements.cartTotalText()).toHaveText(money(product.price));

      // Act
      await cartPage.changeQuantity(product.name, 3);

      // Assert
      await checkout.expectToast(MESSAGES.updated);
      await expect(cartPage.elements.rowLineTotalText(product.name)).toHaveText(money(lineTotal(product.price, 3)));
      await expect(cartPage.elements.cartTotalText()).toHaveText(money(lineTotal(product.price, 3)));
      await checkout.expectCartBadge('3');
    });

    test('TC-2.3: Deleting an item removes it and updates totals and badge', tc('TC-2.3'), async ({ ui, checkout, catalogue }) => {
      // Arrange
      const [keep, remove] = await catalogue.inStock(2);
      const cartPage = ui.toolshop.cartPage;
      await checkout.addToCart(keep, 1, 1);
      await checkout.addToCart(remove, 1, 2);
      await checkout.openCart();
      await expect(cartPage.elements.cartTotalText()).toHaveText(money(lineTotal(keep.price, 1) + lineTotal(remove.price, 1)));

      // Act
      await cartPage.deleteItem(remove.name);

      // Assert
      await checkout.expectToast(MESSAGES.deleted);
      await expect(cartPage.elements.productRow(remove.name)).toHaveCount(0);
      await expect(cartPage.elements.productRow(keep.name)).toBeVisible();
      await expect(cartPage.elements.cartTotalText()).toHaveText(money(keep.price));
      await checkout.expectCartBadge('1');
    });

    test('TC-2.4: Cart quantity below 1 is corrected to 1', tc('TC-2.4'), async ({ ui, checkout, catalogue }) => {
      // Arrange
      const [product] = await catalogue.inStock();
      const cartPage = ui.toolshop.cartPage;
      await checkout.addToCart(product, 2, 2);
      await checkout.openCart();

      // Act
      await cartPage.changeQuantity(product.name, 0);

      // Assert (BR3: quantity is an integer between 1 and 99)
      await expect(cartPage.elements.rowQuantityInput(product.name)).toHaveValue('1');
      await expect(cartPage.elements.rowLineTotalText(product.name)).toHaveText(money(product.price));
    });

    test('TC-2.5: Continue Shopping returns to the shop', tc('TC-2.5'), async ({ page, ui, checkout, catalogue }) => {
      // Arrange
      const [product] = await catalogue.inStock();
      const cartPage = ui.toolshop.cartPage;
      await checkout.addToCart(product, 1, 1);
      await checkout.openCart();

      // Act
      await cartPage.continueShopping();

      // Assert
      await expect(page).toHaveURL(UrlPatterns.home);
      await expect(cartPage.elements.cartTotalText()).toBeHidden();
      await checkout.expectCartBadge('1');
    });

    test('TC-2.6: An empty cart cannot proceed to checkout', tc('TC-2.6'), async ({ ui }) => {
      // Arrange
      const cartPage = ui.toolshop.cartPage;

      // Act
      await cartPage.open();

      // Assert: wait until the wizard has rendered before checking what is missing (BR2)
      await expect(cartPage.elements.billingStepLabel()).toBeVisible();
      await expect(cartPage.elements.cartTable()).toBeHidden();
      await expect(cartPage.elements.proceedButton()).toBeHidden();
      await expect(cartPage.header.elements.cartBadge()).toBeHidden();
    });
  },
);
