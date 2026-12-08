// Slide 19 — Intercept a request and respond with mock data.
// Use page.route() to intercept requests and return custom responses.
// This decouples your tests from real backend servers.
import { test, expect } from '@playwright/test';

test.describe('intercept requests and mock responses', () => {
  test('intercept and mock the login API', async ({ page }) => {
    // Intercept POST requests to /api/auth/login
    await page.route('**/api/auth/login', (route) => {
      // When the page tries to log in, respond with a mocked success.
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          token: 'mock-jwt-token',
          user: {
            id: '123',
            email: 'customer@example.com',
            role: 'customer',
          },
        }),
      });
    });

    await page.goto('/auth/login');

    // Fill in the login form
    await page.getByLabel('Email address').fill('customer@example.com');
    await page.getByRole('textbox', { name: 'Password' }).fill('password123');

    // Submit the form
    await page.getByRole('button', { name: 'Login' }).click();

    // The page receives our mock response, so login "succeeds" instantly.
    // Test that the UI navigated to the account page as expected.
    await expect(page).toHaveURL(/account/);
  });

  test('intercept and mock product listing API', async ({ page }) => {
    // Intercept GET requests to fetch products
    await page.route('**/api/products*', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          products: [
            {
              id: '1',
              name: 'Mock Hammer',
              price: 15.99,
              image: 'https://via.placeholder.com/150',
              description: 'A sturdy mock hammer',
            },
            {
              id: '2',
              name: 'Mock Screwdriver',
              price: 8.99,
              image: 'https://via.placeholder.com/150',
              description: 'A reliable mock screwdriver',
            },
          ],
          total: 2,
        }),
      });
    });

    await page.goto('/');

    // With the mocked API response, our two mock products appear.
    await expect(page.getByText('Mock Hammer')).toBeVisible();
    await expect(page.getByText('Mock Screwdriver')).toBeVisible();

    // We can also verify the UI renders the price correctly.
    await expect(page.getByText('$15.99')).toBeVisible();
  });

  test('intercept with conditional responses based on request body', async ({ page }) => {
    // Intercept POST requests and respond based on what the page sends.
    await page.route('**/api/auth/login', async (route) => {
      const request = route.request();
      const postData = request.postDataJSON();

      // If the email is "admin@...", respond as admin.
      // Otherwise, respond as customer.
      if (postData.email.includes('admin')) {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            token: 'admin-token',
            user: { id: 'admin-123', email: postData.email, role: 'admin' },
          }),
        });
      } else {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            token: 'customer-token',
            user: { id: 'cust-123', email: postData.email, role: 'customer' },
          }),
        });
      }
    });

    await page.goto('/auth/login');

    // Test as customer
    await page.getByLabel('Email address').fill('customer@example.com');
    await page.getByRole('textbox', { name: 'Password' }).fill('pass');
    await page.getByRole('button', { name: 'Login' }).click();

    // Customer response redirects to /account
    await expect(page).toHaveURL(/account/);
  });

  test('intercept multiple endpoints in one test', async ({ page }) => {
    // You can set up multiple route handlers for different endpoints.

    // Mock the login endpoint
    await page.route('**/api/auth/login', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          token: 'mock-token',
          user: { id: '123', email: 'test@example.com', role: 'customer' },
        }),
      });
    });

    // Mock the product listing endpoint
    await page.route('**/api/products*', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          products: [
            { id: '1', name: 'Mock Tool', price: 25.00, image: 'mock.jpg' },
          ],
        }),
      });
    });

    // Now when the page logs in and then loads products, both use mocked data.
    await page.goto('/auth/login');
    await page.getByLabel('Email address').fill('test@example.com');
    await page.getByRole('textbox', { name: 'Password' }).fill('pass');
    await page.getByRole('button', { name: 'Login' }).click();

    await expect(page).toHaveURL(/account/);

    // After login, navigate to products
    await page.goto('/');
    await expect(page.getByText('Mock Tool')).toBeVisible();
  });
});
