// spec: specs/toolshop-checkout-test-plan.md (AC1 – Add Product to Cart)
import { tc } from '../../../../../shared/config/tags.config';
import { test, expect } from '../../../fixtures/toolshop.fixture';
import { MESSAGES } from '../../../models/checkout-messages.const';
import { money } from '../../../helpers/price.helper';

test.describe(
  'AC1 – Add Product to Cart',
  {
    tag: ['@toolshop', '@UI', '@cart', '@SCRUM-102'],
    annotation: [
      { type: 'jira', description: 'SCRUM-102' },
      { type: 'ac', description: 'AC1, BR3, BR8' },
    ],
  },
  () => {
    test('TC-1.1: Product detail page shows name, price, description, quantity selector and Add to cart', tc('TC-1.1'), async ({ ui, checkout, catalogue }) => {
      // Arrange
      const [product] = await catalogue.inStock();
      const { elements } = ui.toolshop.productPage;

      // Act
      await checkout.openProduct(product);

      // Assert
      await expect(elements.priceText(money(product.price))).toBeVisible();
      await expect(elements.descriptionText(product.description)).toBeVisible();
      await expect(elements.quantityInput()).toHaveValue('1');
      await expect(elements.quantityInput()).toHaveAttribute('min', '1');
      await expect(elements.quantityInput()).toHaveAttribute('max', '99');
      await expect(elements.addToCartButton()).toBeEnabled();
    });

    test('TC-1.2: Adding an in-stock product shows a toast and updates the cart badge', tc('TC-1.2', { tier: '@smoke' }), async ({ ui, checkout, catalogue }) => {
      // Arrange
      const [product] = await catalogue.inStock();
      const productPage = ui.toolshop.productPage;
      await checkout.openProduct(product);

      // Act
      await productPage.setQuantity(2);
      await expect(productPage.elements.quantityInput()).toHaveValue('2');
      await productPage.addToCart();

      // Assert
      await checkout.expectToast(MESSAGES.added);
      await checkout.expectCartBadge('2');
    });

    test('TC-1.3: Quantity boundaries: 99 is accepted and 100 is limited to 99', tc('TC-1.3'), async ({ ui, checkout, catalogue }) => {
      // Arrange
      const [product] = await catalogue.inStock();
      const productPage = ui.toolshop.productPage;
      await checkout.openProduct(product);

      // Act
      await productPage.setQuantity(100);

      // Assert (adding to the cart places no order, so no stock is used)
      await expect(productPage.elements.quantityInput()).toHaveValue('99');
      await productPage.addToCart();
      await checkout.expectToast(MESSAGES.added);
      await checkout.expectCartBadge('99');
    });

    test('TC-1.4: Cart badge shows the total quantity of several products', tc('TC-1.4'), async ({ checkout, catalogue }) => {
      // Arrange
      const [first, second] = await catalogue.inStock(2);

      // Act + Assert: the badge is checked after each addition (2, then 3)
      await checkout.addToCart(first, 2, 2);
      await checkout.addToCart(second, 1, 3);
      await checkout.expectCartBadge('3');
    });

    test('TC-1.5: Out-of-stock product cannot be added to the cart', tc('TC-1.5'), async ({ ui, checkout, catalogue }) => {
      // Arrange
      const product = await catalogue.outOfStock();
      const { elements } = ui.toolshop.productPage;

      // Act
      await checkout.openProduct(product);

      // Assert (BR8)
      await expect(elements.outOfStockLabel()).toBeVisible();
      await expect(elements.addToCartButton()).toBeDisabled();
      await expect(elements.quantityInput()).toBeDisabled();
    });
  },
);
