# Demo Run – SCRUM-101 Toolshop Checkout (happy path)

| Field | Value |
|---|---|
| Date | 2026-12-22, approximately 11:43–11:46 UTC |
| Environment | http://45.77.169.70:4200, Toolshop v6.0.0, Chromium Desktop Chrome, Playwright 1.65.1 |
| Plan | [specs/toolshop-checkout-demo-test-plan.md](../specs/toolshop-checkout-demo-test-plan.md) |
| Prompt | [.github/agents/user-stories/QAEnd2EndDemoPromptFile-SCRUM-101.md](../.github/agents/user-stories/QAEnd2EndDemoPromptFile-SCRUM-101.md) |

## AC → TC → file
| AC | TC | File |
|---|---|---|
| AC1 Add to cart | TC-1.1 | `products/toolshop/specs/regression/cart/add-to-cart-demo.spec.ts` |
| AC2 Guest checkout and billing address | TC-2.1 | `products/toolshop/specs/integration/orders/guest-checkout-demo.spec.ts` |
| AC3 Cash on Delivery and invoice | TC-3.1 | same file; only order test |

## Results
| Run | Result | Duration |
|---|---|---|
| Unit/layout/tag checks | 22 passed | 1.3 s |
| Both demo files, Chromium projects | 3 passed, 0 failed, 0 skipped | 8.7 s |
| AC1 `--repeat-each=2` | 2 passed, 0 failed, 0 skipped | 4.3 s |

- **Exploration:** Combination Pliers ($14.15) was in stock. Add-to-cart toast, badge `1`, cart row and total matched. No order was placed during exploration.
- **Healing:** None. Existing specs and framework were reused; no code changes were needed.
- **Observation:** Cart navigation logged 401s and `TypeError` reading `cart_items`. The cart rendered correctly, but the manual MCP browser click on the visible, enabled Proceed button timed out waiting for stability. Automated AC2 and end-to-end tests passed. No acceptance-criteria defect was confirmed.
- **Orders:** 1, by TC-3.1 only.
- **Agent tools:** Specialized planner/generator/healer agents were not callable in this session; the configured instructions were followed using the available browser and Playwright runner.

## Time and DoD
Workflow took approximately 3–4 minutes, within the 5–10 minute budget. Step time: story/review <0.5 min; plan and exploration ~1.5 min; spec review ~0.5 min; test/heal ~0.5 min; summary and publish ~1 min.

- [x] AC1–AC3 each have one happy-path test
- [x] Chromium tests pass; AC1 repeated twice
- [x] Unit/layout/tag checks pass
- [x] Run summary recorded
