# Demo Run – SCRUM-101 Toolshop Checkout (happy path)

| Field | Value |
|---|---|
| Date | 2026-12-22, approximately 11:24–11:39 UTC |
| Environment | http://45.77.169.70:4200, Toolshop v6.0.0, Chromium Desktop Chrome, Playwright 1.65.1 |
| Plan | [specs/toolshop-checkout-demo-test-plan.md](../specs/toolshop-checkout-demo-test-plan.md) |
| Prompt | [.github/agents/user-stories/QAEnd2EndWorkflowDemoPromptFile-SCRUM-101.md](../.github/agents/user-stories/QAEnd2EndWorkflowDemoPromptFile-SCRUM-101.md) |

## AC → TC → file
| AC | TC | File |
|---|---|---|
| AC1 Add to cart | TC-1.1 | `products/toolshop/specs/regression/cart/add-to-cart-demo.spec.ts` |
| AC2 Guest checkout and billing address | TC-2.1 | `products/toolshop/specs/integration/orders/guest-checkout-demo.spec.ts` |
| AC3 Cash on Delivery and invoice | TC-3.1 | same file; only order test |

## Results
| Run | Result | Duration |
|---|---|---|
| Unit/layout/tag checks | 22 passed | 1.8 s |
| Initial combined run | 2 passed, 1 failed (TC-2.1 locator typo) | 7.2 s |
| Correct-config AC1 + AC2 run | 2 passed | 6.0 s |
| AC1 `--repeat-each=2` | 2 passed | 4.0 s |
| TC-3.1 | Passed in initial run; 1 order placed | included above |

- **Exploration:** Combination Pliers ($14.15) was in stock; toast, badge `1`, cart total, guest confirmation and postcode lookup (Autarboulevard / Stroe / Groningen) matched expectations. Reached Payment without ordering during exploration.
- **Healing:** Initial temporary spec used nonexistent `paymentMethodSelect`; the qa/s6 copy correctly uses `methodSelect`. AC2 passed with the correct project config. No page, flow or fixture changes.
- **Observed app errors:** cart navigation logged 401 responses and `TypeError` reading `cart_items`; the cart and checkout UI remained usable. Not confirmed as an AC defect.
- **Orders:** 1, by TC-3.1. No order was placed in later checks.

## Time and DoD
Workflow elapsed about 15 minutes, exceeding the 5–10 minute demo budget due to recovery of the temporary project copy and config/dependency setup. AC1–AC3 are covered; all three passed individually across the recorded runs. AC1 repeat, unit checks and this summary are complete. Publishing is tracked separately in the commit result.
