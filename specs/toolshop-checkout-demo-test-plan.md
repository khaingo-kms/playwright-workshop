# SCRUM-101 Toolshop Checkout – Demo Test Plan (happy path)

## Application Overview

Happy-path plan for SCRUM-101, a demo cut of SCRUM-102. A guest adds one in-stock product, continues as a guest, lets the postcode lookup fill the billing address and pays with Cash on Delivery. Explored on 2026-12-19 (Toolshop v6.0.0, Chromium) without placing an order: the toast, the cart badge "1", the cart total equal to the price, "Continuing as guest: Gina Guest (<email>)", the lookup filling Street/City/State for NL 1011AB 1, and Confirm enabled after choosing Cash on Delivery. Scope: positive scenarios only, Chromium only, at most 1 order per run (scenario 3.1 only); every scenario is Smoke. Test data: an in-stock, non-eco product read from /api/products (catalogue fixture); a unique guest email per run (guest fixture); address NL / 1011AB / 1. Seed: products/toolshop/seed.spec.ts. AC → scenario: AC1 → 1.1; AC2 → 2.1; AC3 → 3.1 (also the end-to-end test).

## Test Scenarios

### 1. AC1 – Add Product to Cart (Smoke)

**Seed:** `products/toolshop/seed.spec.ts`

#### 1.1. 1.1 Guest adds an in-stock product and sees it in the cart

**File:** `products/toolshop/specs/regression/cart/add-to-cart-demo.spec.ts`

**Steps:**
  1. Open the detail page of an in-stock product (from the catalogue fixture)
    - expect: The product heading is shown
  2. Click "Add to cart" with quantity 1
    - expect: The toast "Product added to shopping cart." is shown
    - expect: The cart badge shows "1"
  3. Open the cart from the navbar
    - expect: The product's row is in the cart table
    - expect: The cart total equals the product price, e.g. "$48.41"

### 2. AC2/AC3 – Guest Checkout and Order (Smoke)

**Seed:** `products/toolshop/seed.spec.ts`

#### 2.1. 2.1 Guest continues to the Payment step with a looked-up billing address

**File:** `products/toolshop/specs/integration/orders/guest-checkout-demo.spec.ts`

**Steps:**
  1. Add an in-stock product, open the cart and click "Proceed to checkout"
    - expect: The "Sign in" and "Continue as Guest" tabs are shown
  2. Open "Continue as Guest", enter a unique email, First name Gina, Last name Guest and click "Continue as Guest"
    - expect: "Continuing as guest: Gina Guest (<email>)" is shown with a "Proceed to checkout" button
  3. Click "Proceed to checkout", select Netherlands, enter Postal code 1011AB and House number 1
    - expect: Street, City and State are filled in by the postcode lookup
    - expect: "Proceed to checkout" is enabled
  4. Click "Proceed to checkout"
    - expect: The Payment step is shown with the Payment Method dropdown

#### 2.2. 3.1 Guest pays with Cash on Delivery and receives an invoice number

**File:** `products/toolshop/specs/integration/orders/guest-checkout-demo.spec.ts`

**Steps:**
  1. Reach the Payment step as a unique guest with one in-stock product (as in 2.1)
    - expect: The Payment step is shown
  2. Choose "Cash on Delivery" and click "Confirm"
    - expect: "Payment was successful" is shown
  3. Click "Confirm" again
    - expect: "Thanks for your order! Your invoice number is INV-<digits>." is shown
    - expect: The cart badge disappears
