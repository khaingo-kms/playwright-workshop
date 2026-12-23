# SCRUM-101 – Toolshop Checkout Demo: Happy-Path Test Plan

## Overview

A guest buys one in-stock product with Cash on Delivery through the 4-step wizard on `/checkout`
(Cart → Sign in → Billing Address → Payment). Happy path only, Chromium only, at most one order per run.

- **Story:** `.github/agents/user-stories/SCRUM-101-toolshop-checkout-story-demo.md`
- **Application:** http://45.77.169.70:4200 (shared by the cohort)
- **Seed:** `products/toolshop/seed.spec.ts` (project `toolshop-seed`)
- **Explored:** 2026-12-23, in a browser, as a new visitor. Product page, cart, the "Continue as Guest" tab,
  Billing Address with the postcode lookup, and Payment with Cash on Delivery up to an enabled
  "Confirm". **No order was placed while exploring.**

### Observations from exploration

- After "Add to cart" the toast reads "Product added to shopping cart." and the navbar cart badge shows `1`.
- The cart table has the columns Item, Quantity, Price and Total. For quantity 1 the line total and the cart Total equal the unit price.
- The guest step shows "Continuing as guest: Gina Guest (<email>)" and a "Proceed to checkout" button.
- On Billing Address the Country option for NL is labelled "Netherlands (the)", so select it by value `NL`.
- After the postal code and house number, the status "Looking up your address..." appears. Street, City and State then fill in, and "Proceed to checkout" becomes enabled.
- On Payment, "Confirm" is disabled until a method is chosen. After choosing "Cash on Delivery" it is enabled at once, because that method has no extra fields.
- The story and the app agree everywhere: no differences found.

### Test data

- Guest: a unique email per test from the `guest` fixture, with First name `Gina` and Last name `Guest`.
- Address: Netherlands (`NL`), postal code `1011AB`, house number `1` (`createAddress()`).
- Product: any in-stock product from the API (`catalogue.inStock()`). Never hard-code a product.

### Orders

Only **3.1** confirms an order (1 order per run). 1.1 and 2.1 stop before payment.

## Test Scenarios

### 1. Add to cart (AC1)

**File:** `products/toolshop/specs/regression/cart/add-to-cart-demo.spec.ts`

#### 1.1 Adding an in-stock product shows the toast, badge 1 and the product in the cart (Smoke)

**AC:** AC1, BR2

**Steps:**

1. Open the detail page of an in-stock product from the API.
2. Click "Add to cart" (quantity 1).
   - Expected: the toast "Product added to shopping cart." is shown.
   - Expected: the navbar cart badge shows `1`.
3. Open the cart from the navbar (`/checkout`).
   - Expected: the product's row is shown with quantity `1`.
   - Expected: the cart Total equals the product's price (`$<price>` with 2 decimals).

### 2. Guest checkout and billing address (AC2)

**File:** `products/toolshop/specs/integration/orders/guest-checkout-demo.spec.ts`

#### 2.1 A guest reaches the Payment step with an auto-filled billing address (Smoke)

**AC:** AC2, BR1

**Steps:**

1. Add one in-stock product to the cart and open the cart.
2. Click "Proceed to checkout".
3. Open the "Continue as Guest" tab, enter a unique email, `Gina` and `Guest`, and click "Continue as Guest".
   - Expected: "Continuing as guest: Gina Guest (<email>)" is shown.
   - Expected: a "Proceed to checkout" button is shown.
4. Click "Proceed to checkout" (step 3).
5. Select Netherlands, and enter postal code `1011AB` and house number `1`.
   - Expected: Street, City and State are filled in automatically (not empty).
   - Expected: "Proceed to checkout" is enabled.
6. Click "Proceed to checkout".
   - Expected: the Payment step (heading "Payment") is shown.
   - Do **not** confirm.

### 3. Pay and receive the order confirmation (AC3)

**File:** `products/toolshop/specs/integration/orders/guest-checkout-demo.spec.ts`

#### 3.1 Paying with Cash on Delivery confirms the order with an invoice number (Smoke)

**AC:** AC3, BR3. **Places the run's one order.**

**Steps:**

1. As a new guest with one in-stock product, reach the Payment step (the steps of 2.1).
2. Choose "Cash on Delivery".
   - Expected: "Confirm" is enabled.
3. Click "Confirm".
   - Expected: "Payment was successful" is shown.
4. Click "Confirm" again.
   - Expected: "Thanks for your order! Your invoice number is INV-<digits>." is shown.
   - Expected: the invoice number matches `INV-<digits>`.
   - Expected: the navbar cart badge disappears (the cart is empty).

No separate end-to-end scenario (4.1): 3.1 already walks through AC1–AC3, and a second order would break the one-order limit.

## AC → Scenario

| AC | Scenario | File | Tier | Places an order |
|---|---|---|---|---|
| AC1 | 1.1 | `products/toolshop/specs/regression/cart/add-to-cart-demo.spec.ts` | Smoke | no |
| AC2 | 2.1 | `products/toolshop/specs/integration/orders/guest-checkout-demo.spec.ts` | Smoke | no |
| AC3 | 3.1 | `products/toolshop/specs/integration/orders/guest-checkout-demo.spec.ts` | Smoke | yes (the only one) |
