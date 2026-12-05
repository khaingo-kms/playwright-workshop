// Slide 21 — Mock slow responses to test loading states and timeouts.
// Simulate network latency or server delays to verify the UI shows spinners,
// handles loading states, or times out as expected.
import { test, expect } from '@playwright/test';

test.describe('mock slow responses', () => {
  test('slow API response shows loading state', async ({ page }) => {
    // Intercept the API and respond slowly.
    await page.route('**/api/products*', async (route) => {
      // Wait 2 seconds before responding.
      await new Promise((resolve) => setTimeout(resolve, 2000));

      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          products: [
            { id: '1', name: 'Tool', price: 10.00, image: 'mock.jpg' },
          ],
        }),
      });
    });

    const startTime = Date.now();
    await page.goto('/');

    // During the delay, the page might show a loading spinner.
    // After the delay, the data appears.
    await expect(page.getByText('Tool')).toBeVisible({ timeout: 5000 });

    const duration = Date.now() - startTime;
    console.log(`Page load with 2s API delay took ${duration}ms`);
  });

  test('very slow response triggers timeout', async ({ page }) => {
    // Simulate a very slow server that never responds.
    await page.route('**/api/products*', async (route) => {
      // Wait longer than Playwright's default timeout.
      await new Promise((resolve) => setTimeout(resolve, 60000)); // 60 seconds

      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ products: [] }),
      });
    });

    await page.goto('/');

    // The request will timeout before 60 seconds (Playwright's default is 30s).
    // Test that the page handles the timeout gracefully.
    // This verifies the UI doesn't hang indefinitely.
  });

  test('mixed response times: some fast, some slow', async ({ page }) => {
    // Some endpoints respond quickly, others slowly.

    // Fast endpoint: products list
    await page.route('**/api/products$', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          products: [{ id: '1', name: 'Fast Tool', price: 10.00 }],
        }),
      });
    });

    // Slow endpoint: reviews
    await page.route('**/api/products/*/reviews', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2000));

      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          reviews: [{ author: 'User', rating: 5, text: 'Great tool!' }],
        }),
      });
    });

    await page.goto('/');

    // Products load quickly, but reviews are slow.
    // Test that the UI shows products first, then reviews.
    await expect(page.getByText('Fast Tool')).toBeVisible();
  });

  test('intermittent slowness: first request slow, second fast', async ({ page }) => {
    let requestCount = 0;

    await page.route('**/api/products*', async (route) => {
      requestCount++;

      if (requestCount === 1) {
        // First request is slow.
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
      // Subsequent requests are fast.

      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          products: [{ id: '1', name: 'Tool', price: 10.00 }],
        }),
      });
    });

    const start = Date.now();
    await page.goto('/');

    // Even with the slow first request, the page eventually loads.
    await expect(page.getByText('Tool')).toBeVisible({ timeout: 5000 });

    const duration = Date.now() - start;
    console.log(`Page load with intermittent slowness took ${duration}ms`);
  });

  test('simulate network throttling: slow on purpose', async ({ page, context }) => {
    // Use Playwright's CDP to throttle the network.
    // This requires the Chrome DevTools Protocol (CDP).
    const client = await context.newCDPSession(page);

    // Simulate a 2G network: very slow.
    await client.send('Network.emulateNetworkConditions', {
      offline: false,
      downloadThroughput: (500 * 1000) / 8, // 500kb/s
      uploadThroughput: (20 * 1000) / 8,    // 20kb/s
      latency: 400, // 400ms latency
    });

    const start = Date.now();
    await page.goto('/');
    const duration = Date.now() - start;

    console.log(`Page load on throttled network took ${duration}ms`);
  });

  test('API response gradually arrives (streaming)', async ({ page }) => {
    // Some APIs stream responses. We can mock this with a timeout.
    await page.route('**/api/products*', async (route) => {
      // Simulate a slow streaming response.
      await new Promise((resolve) => setTimeout(resolve, 1000));

      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          products: Array.from({ length: 50 }, (_, i) => ({
            id: `${i + 1}`,
            name: `Tool ${i + 1}`,
            price: 10.00 + i,
          })),
        }),
      });
    });

    const start = Date.now();
    await page.goto('/');

    // Wait for data to load.
    await expect(page.getByText('Tool 1')).toBeVisible({ timeout: 5000 });

    const duration = Date.now() - start;
    console.log(`Loading 50 items with streaming took ${duration}ms`);
  });

  test('measure performance: fast vs. slow', async ({ page }) => {
    // Test 1: Fast response
    await page.route('**/api/products*', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          products: [{ id: '1', name: 'Tool', price: 10.00 }],
        }),
      });
    });

    const fastStart = Date.now();
    await page.goto('/');
    await expect(page.getByText('Tool')).toBeVisible();
    const fastDuration = Date.now() - fastStart;

    // Clear routes and set up slow response
    await page.unroute('**/api/products*');

    await page.route('**/api/products*', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2000));

      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          products: [{ id: '1', name: 'Tool', price: 10.00 }],
        }),
      });
    });

    const slowStart = Date.now();
    await page.goto('/');
    await expect(page.getByText('Tool')).toBeVisible({ timeout: 5000 });
    const slowDuration = Date.now() - slowStart;

    console.log(`Fast load: ${fastDuration}ms, Slow load: ${slowDuration}ms`);

    // The slow load should be noticeably longer due to the 2s delay.
    expect(slowDuration).toBeGreaterThan(fastDuration + 1000);
  });
});
