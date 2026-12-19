// spec: specs/toolshop-checkout-test-plan.md (AC3 – Sign In)
import { tc } from '../../../../../shared/config/tags.config';
import { test, expect } from '../../../fixtures/toolshop.fixture';
import { MESSAGES } from '../../../models/checkout-messages.const';
import { createUnknownEmail } from '../../../models/guest.template';

test.describe(
  'AC3 – Sign In (Step 2)',
  {
    tag: ['@toolshop', '@UI', '@auth', '@SCRUM-102'],
    annotation: [
      { type: 'jira', description: 'SCRUM-102' },
      { type: 'ac', description: 'AC3' },
    ],
  },
  () => {
    test.beforeEach(async ({ checkout, catalogue }) => {
      // Every test brings its own cart item.
      const [product] = await catalogue.inStock();
      await checkout.addToCart(product, 1, 1);
    });

    test('TC-3.1: Step 2 shows the Sign in and Continue as Guest tabs', tc('TC-3.1'), async ({ ui, checkout }) => {
      // Act
      await checkout.openCart();
      await checkout.proceedFromCart();

      // Assert
      const s = ui.toolshop.signInStepPage.elements;
      await expect(s.signInTab()).toBeVisible();
      await expect(ui.toolshop.guestStepPage.elements.guestTab()).toBeVisible();
      await expect(s.emailLabel()).toBeVisible();
      await expect(s.passwordLabel()).toBeVisible();
      await expect(s.loginButton()).toBeVisible();
      await expect(s.registerLink()).toBeVisible();
      await expect(s.forgotPasswordLink()).toBeVisible();
    });

    test('TC-3.2: Valid credentials show the already-logged-in message', tc('TC-3.2', { tier: '@smoke' }), async ({ ui, checkout, customers }) => {
      // Arrange
      await checkout.openCart();
      await checkout.proceedFromCart();

      // Act: waits for the full greeting (the name renders shortly after the message)
      await checkout.signInOnStep2(customers.jane);

      // Assert
      await expect(ui.toolshop.signInStepPage.elements.proceedButton()).toBeVisible();
      await checkout.proceedAsCustomerToBilling();
    });

    test('TC-3.3: Invalid credentials show an error and stay on step 2', tc('TC-3.3'), async ({ ui, checkout, uniqueId }) => {
      // Arrange: an email with no account; wrong passwords on the shared demo accounts could lock them
      await checkout.openCart();
      await checkout.proceedFromCart();

      // Act: the server must answer 401 (retried on ENV-01 connection resets)
      await checkout.submitRejectedLogin(createUnknownEmail(uniqueId), 'wrongpass1');

      // Assert
      const s = ui.toolshop.signInStepPage.elements;
      await expect(s.loginErrorText()).toHaveText(MESSAGES.invalidLogin);
      await expect(s.emailInput()).toBeVisible();
      await expect(s.passwordInput()).toBeVisible();
      await expect(s.anyGreetingText()).toBeHidden();
    });

    test('TC-3.4: A customer who is already logged in can proceed directly from step 2', tc('TC-3.4'), async ({ ui, checkout, customers }) => {
      // Arrange
      await checkout.signInOnLoginPage(customers.jack);

      // Act
      await checkout.openCart();
      await checkout.proceedFromCart({ loggedIn: true });

      // Assert: no login form, only the greeting
      const s = ui.toolshop.signInStepPage.elements;
      await expect(s.greetingText(customers.jack.name)).toBeVisible();
      await expect(s.loginButton()).toBeHidden();
      await checkout.proceedAsCustomerToBilling();
    });
  },
);
