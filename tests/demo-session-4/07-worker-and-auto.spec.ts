// Slide 12 — worker fixtures and automatic fixtures (see scope-fixtures.ts).
// Run with:  npx playwright test 07-worker-and-auto --project=chromium --workers=1
// The console shows "logging in (once)" a single time for all three tests that use apiToken.
import { test, expect } from './scope-fixtures';
import { API_URL, CUSTOMER } from './support/env';

for (const n of [1, 2, 3]) {
  test(`API call ${n} reuses the worker's token`, async ({ request, apiToken }) => {
    const res = await request.get(`${API_URL}/users/me`, {
      headers: { Authorization: `Bearer ${apiToken}` },
    });
    await expect(res).toBeOK();
    expect((await res.json()).email).toBe(CUSTOMER.email);
  });
}

test('home page loads without JavaScript errors', async ({ page }) => {
  // noPageErrors is not in the parameter list, but it runs anyway (auto: true)
  // and fails this test after it ends if the page threw an uncaught error.
  await page.goto('/');
  await expect(page.getByTestId('product-name').first()).toBeVisible();
});
