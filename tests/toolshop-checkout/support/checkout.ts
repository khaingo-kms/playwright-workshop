// Shared steps and test data for the SCRUM-102 checkout suite.
// spec: specs/toolshop-checkout-test-plan.md
import { expect, type APIRequestContext, type Page, type TestInfo } from '@playwright/test';

export type Product = { id: string; name: string; price: number; description: string; inStock: boolean; ecoFriendly: boolean };

// Test data comes from the API (the web app proxies it under /api), not from hard-coded ids:
// the shared environment's stock changes during the day as the whole cohort places orders,
// so a fixed product can run out of stock (this happened to "Pliers" on 2026-12-19).
let catalogue: Promise<Product[]> | undefined;

async function loadCatalogue(request: APIRequestContext): Promise<Product[]> {
  const products: Product[] = [];
  for (let page = 1, last = 1; page <= last; page++) {
    // Test-data setup only: retry when the shared server does not answer (ENV-01, connect ETIMEDOUT).
    let body:
      | { last_page: number; data: { id: string; name: string; price: number | string; description: string; in_stock: boolean; is_rental: boolean; is_eco_friendly: boolean }[] }
      | undefined;
    await expect(async () => {
      const response = await request.get(`/api/products?page=${page}`, { timeout: 10_000 });
      expect(response.ok(), `GET /api/products?page=${page}`).toBeTruthy();
      body = await response.json();
    }).toPass({ intervals: [1_000, 3_000], timeout: 30_000 });
    if (!body) throw new Error(`GET /api/products?page=${page} returned no body`);
    last = body.last_page;
    for (const p of body.data) {
      if (p.is_rental) continue;
      products.push({
        id: p.id,
        name: p.name.trim(),
        price: Number(p.price),
        description: p.description,
        inStock: !!p.in_stock,
        ecoFriendly: !!p.is_eco_friendly,
      });
    }
  }
  return products;
}

export function products(request: APIRequestContext) {
  // Do not keep a failed load: the next test in this worker must try again.
  catalogue ??= loadCatalogue(request).catch((error) => {
    catalogue = undefined;
    throw error;
  });
  return catalogue;
}

function stableHash(text: string) {
  let h = 0;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

/**
 * Returns `count` different in-stock products. Each test gets its own slice of the catalogue
 * (based on its title), so orders spread over many products instead of using up one of them.
 */
export async function inStockProducts(request: APIRequestContext, testInfo: TestInfo, count = 1) {
  // Eco-friendly products get an "Eco-Friendly Discount (5%)" in the cart that SCRUM-102 does not
  // describe (BR4 says total = sum of unit price x quantity), so they are left out (see OBS-3).
  const all = (await products(request)).filter((p) => p.inStock && !p.ecoFriendly);
  // Names must be unique and not contained in each other, so name-based locators stay unambiguous.
  const usable = all.filter((p) => !all.some((o) => o !== p && o.name.includes(p.name)));
  expect(usable.length, 'in-stock products available').toBeGreaterThanOrEqual(count);
  const start = stableHash(`${testInfo.titlePath.join('>')}${testInfo.project.name}`) % usable.length;
  return Array.from({ length: count }, (_, i) => usable[(start + i) % usable.length]);
}

export async function outOfStockProduct(request: APIRequestContext) {
  const product = (await products(request)).find((p) => !p.inStock);
  expect(product, 'an out-of-stock product exists in the catalogue').toBeDefined();
  return product!;
}

/** BR4: unit price × quantity, rounded to 2 decimals. */
export const lineTotal = (price: number, quantity: number) => Math.round(price * quantity * 100) / 100;

// Demo accounts: used to log in only, never modified.
export const CUSTOMERS = {
  jane: { email: 'customer@practicesoftwaretesting.com', password: 'welcome01', name: 'Jane Doe' },
  jack: { email: 'customer2@practicesoftwaretesting.com', password: 'welcome01', name: 'Jack Howe' },
} as const;

export const ADDRESS = { country: 'NL', postalCode: '1011AB', houseNumber: '1' } as const;

export const CREDIT_CARD = {
  number: '4111-1111-1111-1111',
  expiry: '12/2030',
  cvv: '123',
  holder: 'Gina Guest',
} as const;

export const MESSAGES = {
  added: 'Product added to shopping cart.',
  updated: 'Product quantity updated.',
  deleted: 'Product deleted.',
  paymentSuccess: 'Payment was successful',
  invoice: /^Thanks for your order! Your invoice number is INV-\d+\.$/,
} as const;

/** Unique guest per test run, so parallel workers and other students never collide. */
export function uniqueGuest(testInfo: TestInfo) {
  const stamp = `${Date.now()}${testInfo.workerIndex}${testInfo.repeatEachIndex}${Math.floor(Math.random() * 1000)}`;
  return { email: `guest+${stamp}@example.com`, firstName: 'Gina', lastName: 'Guest' };
}

export const money = (value: number) => `$${value.toFixed(2)}`;

/** Toasts stack, so the same text can be shown more than once: assert on the newest one. */
export async function expectToast(page: Page, text: string) {
  await expect(page.getByRole('alert').filter({ hasText: text }).last()).toBeVisible();
}

export function cartBadge(page: Page) {
  return page.getByTestId('cart-quantity');
}

/** Adds a product through the product page and waits for the toast and the badge total. */
export async function addToCart(page: Page, product: Product, quantity = 1, expectedBadge?: number) {
  await page.goto(`/product/${product.id}`);
  await expect(page.getByRole('heading', { level: 1, name: product.name })).toBeVisible();
  if (quantity !== 1) {
    await page.getByRole('spinbutton', { name: 'Quantity' }).fill(String(quantity));
  }
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await expectToast(page, MESSAGES.added);
  if (expectedBadge !== undefined) {
    await expect(cartBadge(page)).toHaveText(String(expectedBadge));
  }
}

export async function openCart(page: Page) {
  await page.getByRole('link', { name: 'cart' }).click();
  await expect(page.getByTestId('cart-total')).toBeVisible();
}

/** The cart row of a product, found through its labelled quantity field ("Quantity for <name>"). */
export function cartRow(page: Page, product: Product) {
  return page.getByRole('row').filter({
    has: page.getByRole('spinbutton', { name: `Quantity for ${product.name}`, exact: true }),
  });
}

/** Cart (step 1) -> step 2: the Sign in tabs for a visitor, the greeting for a logged-in customer. */
export async function proceedFromCart(page: Page, { loggedIn = false } = {}) {
  await page.getByTestId('proceed-1').click();
  if (loggedIn) {
    await expect(page.getByTestId('proceed-2')).toBeVisible();
  } else {
    await expect(page.getByRole('tab', { name: 'Sign in' })).toBeVisible();
  }
}

export async function loginOnStep2(page: Page, email: string, password: string) {
  await page.getByTestId('email').fill(email);
  await page.getByTestId('password').fill(password);
  await page.getByRole('button', { name: 'Login' }).click();
}

export async function continueAsGuest(page: Page, guest: { email: string; firstName: string; lastName: string }) {
  await page.getByRole('tab', { name: 'Continue as Guest' }).click();
  await page.getByTestId('guest-email').fill(guest.email);
  await page.getByTestId('guest-first-name').fill(guest.firstName);
  await page.getByTestId('guest-last-name').fill(guest.lastName);
  await page.getByRole('button', { name: 'Continue as Guest' }).click();
  await expect(
    page.getByText(`Continuing as guest: ${guest.firstName} ${guest.lastName} (${guest.email})`),
  ).toBeVisible();
}

export function billingFields(page: Page) {
  return {
    country: page.getByRole('combobox', { name: 'Country' }),
    postalCode: page.getByRole('textbox', { name: 'Postal code' }),
    houseNumber: page.getByRole('textbox', { name: 'House number' }),
    street: page.getByRole('textbox', { name: 'Street' }),
    city: page.getByRole('textbox', { name: 'City' }),
    state: page.getByRole('textbox', { name: 'State' }),
    proceed: page.getByTestId('proceed-3'),
  };
}

/**
 * Fills country, postal code and house number and waits for the postcode lookup to fill the rest.
 * For a logged-in customer pass `prefilled`: the profile pre-fill arrives asynchronously and would
 * otherwise overwrite the values typed here (observed in Firefox and Chromium).
 */
export async function fillBillingAddress(page: Page, { prefilled = false } = {}) {
  const f = billingFields(page);
  if (prefilled) {
    await expect(f.city).not.toHaveValue('');
  }
  const lookups = trackPostcodeLookups(page);
  try {
    await f.country.selectOption(ADDRESS.country);
    await f.postalCode.fill(ADDRESS.postalCode);
    await f.houseNumber.fill(ADDRESS.houseNumber);
    await f.houseNumber.blur();
    // The lookup fills Street, City and State asynchronously. It can fire more than once (on input
    // and on blur), and a late answer overwrites the fields, so wait until all lookups have settled.
    await lookups.settled();
  } finally {
    lookups.stop();
  }
  await expect(f.street).not.toHaveValue('');
  await expect(f.city).not.toHaveValue('');
  await expect(f.state).not.toHaveValue('');
  await expect(f.proceed).toBeEnabled();
}

/** Counts postcode-lookup requests so a test can wait until none is running or about to start. */
function trackPostcodeLookups(page: Page) {
  let started = 0;
  let finished = 0;
  let lastActivity = Date.now();
  const isLookup = (r: { url(): string }) => r.url().includes('/postcode-lookup');
  const onStart = (r: { url(): string }) => {
    if (isLookup(r)) { started++; lastActivity = Date.now(); }
  };
  const onEnd = (r: { url(): string }) => {
    if (isLookup(r)) { finished++; lastActivity = Date.now(); }
  };
  page.on('request', onStart);
  page.on('requestfinished', onEnd);
  page.on('requestfailed', onEnd);
  return {
    settled: () =>
      expect
        .poll(() => started > 0 && started === finished && Date.now() - lastActivity > 1000, {
          message: 'postcode lookups have settled',
          intervals: [250],
        })
        .toBe(true),
    stop: () => {
      page.off('request', onStart);
      page.off('requestfinished', onEnd);
      page.off('requestfailed', onEnd);
    },
  };
}

/** Billing (step 3) -> Payment (step 4). */
export async function proceedToPayment(page: Page) {
  await billingFields(page).proceed.click();
  await expect(page.getByRole('heading', { name: 'Payment' })).toBeVisible();
}

/** Starts with an empty cart, adds an in-stock product and walks to the Billing Address step as a unique guest. */
export async function reachBillingAsGuest(page: Page, request: APIRequestContext, testInfo: TestInfo) {
  const guest = uniqueGuest(testInfo);
  const [product] = await inStockProducts(request, testInfo);
  await addToCart(page, product, 1, 1);
  await openCart(page);
  await proceedFromCart(page);
  await continueAsGuest(page, guest);
  await page.getByTestId('proceed-2-guest').click();
  await expect(billingFields(page).country).toBeVisible();
  return guest;
}

export async function reachPaymentAsGuest(page: Page, request: APIRequestContext, testInfo: TestInfo) {
  const guest = await reachBillingAsGuest(page, request, testInfo);
  await fillBillingAddress(page);
  await proceedToPayment(page);
  return guest;
}

export function paymentControls(page: Page) {
  return {
    method: page.getByRole('combobox', { name: 'Payment Method' }),
    confirm: page.getByRole('button', { name: 'Confirm' }),
  };
}

export async function fillCreditCard(page: Page, card: Partial<Record<keyof typeof CREDIT_CARD, string>> = {}) {
  const c = { ...CREDIT_CARD, ...card };
  await page.getByRole('textbox', { name: 'Credit Card Number' }).fill(c.number);
  await page.getByRole('textbox', { name: 'Expiration Date' }).fill(c.expiry);
  await page.getByRole('textbox', { name: 'CVV' }).fill(c.cvv);
  await page.getByRole('textbox', { name: 'Card Holder Name' }).fill(c.holder);
}

/** Clicks Confirm twice (payment, then order) and returns the invoice number. */
export async function confirmOrder(page: Page) {
  const { confirm } = paymentControls(page);
  await expect(confirm).toBeEnabled();
  await confirm.click();
  await expect(page.getByTestId('payment-success-message')).toHaveText(MESSAGES.paymentSuccess);
  await confirm.click();
  const confirmation = page.getByText(/Thanks for your order! Your invoice number is/);
  await expect(confirmation).toHaveText(MESSAGES.invoice);
  const invoiceNumber = ((await confirmation.textContent()) ?? '').match(/INV-\d+/)?.[0] ?? '';
  // BR7: a successful order empties the cart, so the badge disappears.
  await expect(cartBadge(page)).toBeHidden();
  return invoiceNumber;
}

/** Attaches a screenshot of the final page state when a test did not end as expected. */
export async function attachScreenshotOnFailure(page: Page, testInfo: TestInfo) {
  if (testInfo.status !== testInfo.expectedStatus) {
    await testInfo.attach('final-state', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
  }
}
