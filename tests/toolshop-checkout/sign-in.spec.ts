// spec: specs/toolshop-checkout-test-plan.md (AC3 – Sign In)
// seed: tests/seed.spec.ts
import { test, expect } from './support/fixtures';
import {
  CUSTOMERS,
  addToCart,
  attachScreenshotOnFailure,
  billingFields,
  inStockProducts,
  loginOnStep2,
  openCart,
  proceedFromCart,
} from './support/checkout';

test.describe('AC3 – Sign In (Step 2)', () => {
  test.beforeEach(async ({ page, request }, testInfo) => {
    // Every test brings its own cart item.
    const [product] = await inStockProducts(request, testInfo);
    await addToCart(page, product, 1, 1);
  });

  test.afterEach(async ({ page }, testInfo) => {
    await attachScreenshotOnFailure(page, testInfo);
  });

  test('3.1 Step 2 shows the Sign in and Continue as Guest tabs', async ({ page }) => {
    // 1. Open the cart and click "Proceed to checkout"
    await openCart(page);
    await proceedFromCart(page);
    await expect(page.getByRole('tab', { name: 'Sign in' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Continue as Guest' })).toBeVisible();
    // Both tabs contain an "Email address *" label, so check the one in the Sign in panel.
    const signIn = page.getByRole('tabpanel').filter({ has: page.getByTestId('login-submit') });
    await expect(signIn.getByText('Email address *', { exact: true })).toBeVisible();
    await expect(signIn.getByText('Password *', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Login' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Register your account' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Forgot your Password?' })).toBeVisible();
  });

  test('3.2 Valid credentials show the already-logged-in message', async ({ page }) => {
    // 1. Enter valid customer credentials and click "Login"
    await openCart(page);
    await proceedFromCart(page);
    await loginOnStep2(page, CUSTOMERS.jane.email, CUSTOMERS.jane.password);
    // The name is filled in shortly after the message first renders, so wait for the full text.
    await expect(
      page.getByText(`Hello ${CUSTOMERS.jane.name}, you are already logged in. You can proceed to checkout.`),
    ).toBeVisible();
    await expect(page.getByTestId('proceed-2')).toBeVisible();

    // 2. Click "Proceed to checkout"
    await page.getByTestId('proceed-2').click();
    await expect(billingFields(page).country).toBeVisible();
  });

  test('3.3 Invalid credentials show an error and stay on step 2', async ({ page }, testInfo) => {
    // 1. Enter credentials that do not match an account and click "Login".
    // A non-existent email is used on purpose: repeated wrong passwords on the shared demo
    // accounts can block them for the whole cohort.
    await openCart(page);
    await proceedFromCart(page);
    const email = `unknown+${Date.now()}${testInfo.workerIndex}@example.com`;
    await page.getByTestId('email').fill(email);
    await page.getByTestId('password').fill('wrongpass1');
    // ENV-01: under suite load the shared server sometimes resets the login connection
    // (net::ERR_CONNECTION_RESET / NS_ERROR_NET_RESET) and the UI shows "Login failed".
    // That is not what this test checks, so the click is repeated until the server answers.
    await expect(async () => {
      const loginRequest = page.waitForRequest((r) => r.url().includes('/users/login') && r.method() === 'POST');
      await page.getByRole('button', { name: 'Login' }).click();
      const request = await loginRequest;
      const response = await request.response();
      if (!response) {
        testInfo.annotations.push({ type: 'environment', description: `ENV-01 login request failed: ${request.failure()?.errorText}` });
      }
      // The credentials are rejected by the server (401), and the UI must report it as AC3 requires.
      expect(response?.status()).toBe(401);
    }).toPass({ intervals: [1_000, 2_000, 4_000], timeout: 20_000 });
    await expect(page.getByTestId('login-error')).toHaveText('Invalid email or password');
    await expect(page.getByTestId('email')).toBeVisible();
    await expect(page.getByTestId('password')).toBeVisible();
    await expect(page.getByText(/you are already logged in/)).toBeHidden();
  });

  test('3.4 A customer who is already logged in can proceed directly from step 2', async ({ page }) => {
    // 1. Sign in on /auth/login
    await page.goto('/auth/login');
    await page.getByTestId('email').fill(CUSTOMERS.jack.email);
    await page.getByTestId('password').fill(CUSTOMERS.jack.password);
    await page.getByRole('button', { name: 'Login' }).click();
    await expect(page).toHaveURL(/\/account/);

    // 2. Open the cart and click "Proceed to checkout": no login form, only the greeting
    await openCart(page);
    await proceedFromCart(page, { loggedIn: true });
    await expect(
      page.getByText(`Hello ${CUSTOMERS.jack.name}, you are already logged in. You can proceed to checkout.`),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Login' })).toBeHidden();
    await page.getByTestId('proceed-2').click();
    await expect(billingFields(page).country).toBeVisible();
  });
});
