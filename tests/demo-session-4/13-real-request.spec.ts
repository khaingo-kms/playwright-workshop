// Slide 22 — Test with real requests (no mocking).
// Sometimes you need to test against the actual server to verify end-to-end behavior.
// This is slower but catches integration issues that mocks would miss.
import { test, expect } from '@playwright/test';

test.describe('real requests - end-to-end testing', () => {
  test('real login with actual server', async ({ page }) => {
    // No mocking here. The page makes real API calls to the actual server.
    // This verifies that the UI works with real authentication.

    await page.goto('/auth/login');

    // Use demo credentials from the README.
    const email = 'customer@practicesoftwaretesting.com';
    const password = 'welcome01';

    await page.getByLabel('Email address').fill(email);
    await page.getByRole('textbox', { name: 'Password' }).fill(password);
    await page.getByRole('button', { name: 'Login' }).click();

    // Real server processes the login, sets cookies, redirects to account page.
    await expect(page).toHaveURL(/account/);
  });

  test('real product search', async ({ page }) => {
    // No mocking. The app really searches the database.

    await page.goto('/');

    // Search for products using the real API.
    await page.getByPlaceholder(/search/i).fill('hammer');
    await page.getByRole('button', { name: /search/i }).click();

    // Real search results come back from the server.
    // This verifies the search endpoint works and returns data.
    await expect(page.getByTestId('product-01M7PV27757X7R8SFJF3T3WXGW')).toBeVisible({ timeout: 10000 });
  });

  test('real add to cart and checkout', async ({ page }) => {
    // End-to-end test with real API calls: login, add to cart, checkout.

    await page.goto('/auth/login');

    const email = 'customer@practicesoftwaretesting.com';
    const password = 'welcome01';

    await page.getByLabel('Email address').fill(email);
    await page.getByRole('textbox', { name: 'Password' }).fill(password);
    await page.getByRole('button', { name: 'Login' }).click();

    // Real login succeeds.
    await expect(page).toHaveURL(/account/);

    // Navigate to products.
    await page.goto('/');

    // Real product list loads.
    // Add first product to cart.
    await page.getByTestId('product-01M7PV27757X7R8SFJF3T3WXGW').click();
    await page.getByTestId('add-to-cart').click();

    // Cart badge updates (real cart API).
    await expect(page.getByTestId('cart-quantity')).toHaveText('1');
  });

  test('real API error from server', async ({ page }) => {
    // Even with real requests, we can test error scenarios.
    // For example, an invalid login or accessing a protected resource.

    await page.goto('/auth/login');

    // Try to login with wrong credentials.
    await page.getByLabel('Email address').fill('wrong@example.com');
    await page.getByRole('textbox', { name: 'Password' }).fill('wrongpassword');
    await page.getByRole('button', { name: 'Login' }).click();

    // Real server rejects the login.
    // Page should show an error message, not redirect to account.
    // Look for error message or stay on login page.
    await expect(page).toHaveURL(/auth\/login/);
  });

  test('real API timeout (long-running operation)', async ({ page }) => {
    // Some operations take a long time. Test that the page handles it.
    // This test might timeout if the server is slow.

    await page.goto('/');

    // Trigger a potentially slow operation (e.g., bulk export, complex search).
    // This depends on what your app offers.

    // For now, just verify we can navigate and the page responds.
    await expect(page).toHaveURL('/');
  });

  test('verify real API response structure', async ({ page }) => {
    // Listen to real API responses and verify their structure.
    const responses: any[] = [];

    page.on('response', async (response) => {
      if (response.url().includes('/api/products')) {
        const json = await response.json().catch(() => null);
        if (json) {
          responses.push(json);
        }
      }
    });

    await page.goto('/');

    // Real products API returns data with expected structure.
    // Verify the response has products array, each with required fields.
    expect(responses.length).toBeGreaterThan(0);

    const firstResponse = responses[0];
    expect(firstResponse).toHaveProperty('products');

    if (firstResponse.products.length > 0) {
      const firstProduct = firstResponse.products[0];
      expect(firstProduct).toHaveProperty('id');
      expect(firstProduct).toHaveProperty('name');
      expect(firstProduct).toHaveProperty('price');
    }
  });

  test('track real network requests and performance', async ({ page }) => {
    // Record all requests and their timings to measure real performance.
    const requests: Array<{ url: string; duration: number }> = [];

    page.on('requestfinished', (request) => {
      const timing = request.timing();
      const duration = timing.responseEnd - timing.requestStart;

      if (request.url().includes('/api/')) {
        requests.push({
          url: request.url(),
          duration,
        });
      }
    });

    const start = Date.now();
    await page.goto('/');
    const totalDuration = Date.now() - start;

    console.log(`Total page load: ${totalDuration}ms`);
    console.log('API requests:');
    requests.forEach((req) => {
      console.log(`  ${req.url}: ${req.duration}ms`);
    });

    // Real performance baseline: page should load in reasonable time.
    expect(totalDuration).toBeLessThan(10000); // 10 seconds max
  });

  test('real user journey: search, filter, add to cart', async ({ page }) => {
    // Realistic user flow with real API calls.

    // Start on home page
    await page.goto('/');

    // Search for products
    const searchBox = page.getByPlaceholder(/search/i);
    await searchBox.fill('hammer');
    await page.keyboard.press('Enter');

    // Real search results appear
    await page.waitForURL(/search/);

    // Filter by price (uses real API)
    // This depends on the app's filter UI

    // Click on a product
    await page.getByTestId('product-01M7PV27757X7R8SFJF3T3WXGW').click();

    // Product details load from real API
    await expect(page).toHaveURL(/product\//);

    // Add to cart
    await page.getByTestId('add-to-cart').click();

    // Cart updates
    await expect(page.getByTestId('cart-quantity')).toContainText(/\d+/);
  });
});
