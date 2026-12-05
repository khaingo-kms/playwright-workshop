// Slide 23 — Record and replay with HAR (HTTP Archive).
// HAR is a standard format for recording HTTP exchanges.
// Playwright can record real API calls to a HAR file, then replay them without the server.
// This combines the benefits of real tests (actual data) with mocking (no server dependency).
import { test, expect } from '@playwright/test';

test.describe('HAR: record and replay', () => {
  test('record real API calls to HAR file', async ({ page }) => {
    // Record all network activity to a HAR file.
    // This captures real requests and responses from the actual server.

    // Start recording HTTP activity.
    await page.routeFromHAR('./tests/demo-session-4/hars/product-search.har', {
      url: '**/api/**',
      update: true, // Update (re-record) the HAR file on this run.
    });

    // Navigate and interact normally.
    // The browser makes real API calls, and Playwright records them to the HAR.
    await page.goto('/');

    // Search for products - this API call is recorded.
    await page.getByPlaceholder(/search/i).fill('hammer');
    await page.keyboard.press('Enter');

    // Wait for results.
    await expect(page.getByTestId('product-01M7PV27757X7R8SFJF3T3WXGW')).toBeVisible({ timeout: 10000 });

    // The HAR file now contains the real request and response.
    // On the next run, we can replay from this HAR without calling the server.
  });

  test('replay API calls from recorded HAR file', async ({ page }) => {
    // Load and replay API calls from a previously recorded HAR file.
    // The page makes the same requests, but Playwright intercepts them
    // and responds with recorded data instead of calling the real server.

    await page.routeFromHAR('./tests/demo-session-4/hars/product-search.har', {
      url: '**/api/**',
      update: false, // Replay from the existing HAR, don't update it.
    });

    // Navigate normally.
    // The app makes API calls, but they're intercepted and answered from the HAR.
    await page.goto('/');

    // Search for products.
    await page.getByPlaceholder(/search/i).fill('hammer');
    await page.keyboard.press('Enter');

    // Results appear from the recorded HAR file, not the real server.
    // This is fast and doesn't depend on server availability.
    await expect(page.getByTestId('product-01M7PV27757X7R8SFJF3T3WXGW')).toBeVisible();
  });

  test('HAR replay: login sequence', async ({ page }) => {
    // Record or replay a login sequence with HAR.

    // For the first run, set update: true to record the real login flow.
    // For subsequent runs, set update: false to replay from the recording.

    await page.routeFromHAR('./tests/demo-session-4/hars/login.har', {
      url: '**/api/auth/**',
      update: false, // Use existing HAR
    });

    await page.goto('/auth/login');

    // Fill in credentials
    await page.getByLabel('Email address').fill('customer@practicesoftwaretesting.com');
    await page.getByRole('textbox', { name: 'Password' }).fill('welcome01');

    // Submit
    await page.getByRole('button', { name: 'Login' }).click();

    // The login request and response come from the HAR file.
    // This provides a real response (actual token, user data) without server dependency.
    await expect(page).toHaveURL(/account/);
  });

  test('partial HAR recording: mock some, record others', async ({ page }) => {
    // You can combine route handlers and HAR replay.

    // Set up HAR for some endpoints
    await page.routeFromHAR('./tests/demo-session-4/hars/products.har', {
      url: '**/api/products**',
      update: false,
    });

    // And mock other endpoints explicitly
    await page.route('**/api/auth/**', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          token: 'mock-token',
          user: { id: '123', email: 'test@example.com', role: 'customer' },
        }),
      });
    });

    // Now products come from HAR, auth requests are mocked.
    await page.goto('/');

    // This flexibility lets you use real data for complex scenarios (products list)
    // while keeping auth simple and predictable with mocking.
  });

  test('HAR fallback: replay if available, otherwise live', async ({ page }) => {
    // This pattern tries to use HAR first, falls back to real server if HAR doesn't exist.
    // However, Playwright's routeFromHAR throws if the file doesn't exist.
    // A more practical approach: always use a specific HAR, and re-record when needed.

    try {
      await page.routeFromHAR('./tests/demo-session-4/hars/fallback.har', {
        url: '**/api/**',
        update: false,
      });
    } catch (e) {
      console.log('HAR file not found, using live server');
      // HAR doesn't exist, so live requests will be made.
    }

    await page.goto('/');

    // The page loads with either HAR data or live server data.
  });

  test('update HAR: re-record if data changes', async ({ page }) => {
    // Over time, server responses might change (prices, product lists, etc.).
    // You can update the HAR to capture the new data.

    // On CI or when you want fresh data, run with update: true.
    // This re-records all requests and responses.

    const shouldUpdate = process.env.UPDATE_HAR === 'true';

    await page.routeFromHAR('./tests/demo-session-4/hars/products-updated.har', {
      url: '**/api/products**',
      update: shouldUpdate,
    });

    await page.goto('/');
    await page.getByPlaceholder(/search/i).fill('hammer');
    await page.keyboard.press('Enter');

    await expect(page.getByTestId('product-01M7PV27757X7R8SFJF3T3WXGW')).toBeVisible({ timeout: 10000 });

    // If UPDATE_HAR=true was set, the HAR file is now updated with current server responses.
    console.log(`HAR ${shouldUpdate ? 'updated' : 'replayed'}`);
  });

  test('HAR with matching strategy: match by URL and method', async ({ page }) => {
    // HAR can match requests in different ways.
    // By default, it matches by URL.

    await page.routeFromHAR('./tests/demo-session-4/hars/detailed.har', {
      url: '**/api/**',
      update: false,
    });

    // GET /api/products -> matched from HAR
    // POST /api/products/filter -> also matched from HAR (if recorded)

    await page.goto('/');
    await page.getByPlaceholder(/search/i).fill('hammer');
    await page.keyboard.press('Enter');

    await expect(page.getByTestId('product-01M7PV27757X7R8SFJF3T3WXGW')).toBeVisible();
  });

  test('HAR benefits: fast, isolated, deterministic', async ({ page }) => {
    // HAR replay gives you several advantages:
    // 1. Fast: no network round-trips, instant responses
    // 2. Isolated: no dependency on server availability or state
    // 3. Deterministic: same responses every time

    const startTime = Date.now();

    await page.routeFromHAR('./tests/demo-session-4/hars/benchmark.har', {
      url: '**/api/**',
      update: false,
    });

    await page.goto('/');

    const duration = Date.now() - startTime;
    console.log(`Page load with HAR replay: ${duration}ms`);

    // With HAR, the page loads from cached responses instantly (< 100ms typically).
    // Without HAR (real API), it would take several seconds.
  });

  test('HAR and mocking: use HAR for data, mock for edge cases', async ({ page }) => {
    // Best practice: use HAR for the happy path (real data),
    // then mock edge cases (errors, timeouts, etc.) on top.

    // Load happy path from HAR
    await page.routeFromHAR('./tests/demo-session-4/hars/happy-path.har', {
      url: '**/api/products**',
      update: false,
    });

    // But mock error scenarios
    await page.route('**/api/products/*/reviews', (route) => {
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Review service down' }),
      });
    });

    // Now you have:
    // - Real product data (from HAR, fast and isolated)
    // - Controlled error scenario (mocked)
    // This tests the full error recovery path without server dependency.

    await page.goto('/');
    await expect(page.getByTestId('product-01M7PV27757X7R8SFJF3T3WXGW')).toBeVisible();
  });

  test('view and understand HAR file format', async ({ page }) => {
    // A HAR file is JSON. You can open and read it to understand what was recorded.

    // For example: ./tests/demo-session-4/hars/example.har
    // The structure is:
    // {
    //   "log": {
    //     "version": "1.2",
    //     "creator": { "name": "Playwright" },
    //     "entries": [
    //       {
    //         "request": {
    //           "method": "GET",
    //           "url": "https://example.com/api/products",
    //           "headers": [...]
    //         },
    //         "response": {
    //           "status": 200,
    //           "content": {
    //             "mimeType": "application/json",
    //             "text": "{...json data...}"
    //           }
    //         }
    //       }
    //     ]
    //   }
    // }

    // You can manually inspect and edit HAR files if needed
    // (e.g., to add edge case responses, remove sensitive data, etc.)
  });
});
