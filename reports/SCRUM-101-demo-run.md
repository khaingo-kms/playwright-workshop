# Demo Run – SCRUM-101 Toolshop Checkout (happy path)

| | |
|---|---|
| **Date** | 2026-12-19, run 2: 14:27–14:30 UTC (run 1: 13:59–14:02 UTC) |
| **Environment** | http://45.77.169.70:4200 (Toolshop), Chromium (Desktop Chrome), Playwright 1.66.1 |
| **Plan** | [specs/toolshop-checkout-demo-test-plan.md](../specs/toolshop-checkout-demo-test-plan.md) |
| **Prompt** | [QAEnd2EndDemoPromptFile-SCRUM-101.md](../.github/agents/user-stories/QAEnd2EndDemoPromptFile-SCRUM-101.md) |

## AC → TC → file
| AC | TC | File |
|---|---|---|
| AC1 Add to cart | TC-1.1 | `products/toolshop/specs/regression/cart/add-to-cart-demo.spec.ts` |
| AC2 Guest checkout and billing address | TC-2.1 | `products/toolshop/specs/integration/orders/guest-checkout-demo.spec.ts` |
| AC3 Cash on Delivery and order confirmation (also the end-to-end test) | TC-3.1 | same file; the only test that places an order |

## Results (run 2)
| Run | Command | Result | Duration |
|---|---|---|---|
| – | `--project=unit` (layout rules and tag lint) | 22 passed | 1 s |
| 1 | both demo files, `toolshop-regression` + `toolshop-integration` | **3 passed** | 6.5 s |
| 2 | AC1 file, `--repeat-each=2` (no order) | **2 passed** | 4.5 s |

Run 1 of the demo had the same result: 3 passed in 8 s, 2 passed in 5 s.

- **Exploration:** Bolt Cutters $48.41 → toast "Product added to shopping cart.", badge 1, cart total $48.41 → guest confirmed → postcode lookup filled "Autarboulevard / Stroe / Groningen" → Cash on Delivery enabled Confirm. No order placed while exploring. The plan and both specs still match the app, so they were kept unchanged.
- **Healing:** none needed; every test passed on the first run.
- **Defects:** none found.
- **Orders placed:** 1 (TC-3.1).

## Time per step (budget 5–10 min)
| Step | Time |
|---|---|
| 1 Read story | < 0.5 min |
| 2 Plan (light exploration, no order) | ~0.5 min |
| 3 Generate (existing specs re-checked against the plan; unit checks) | < 0.5 min |
| 4 Run and heal | < 0.5 min |
| 5 Summary and 6 commit | ~1 min |
| **Total** | **about 3 min**, within budget |

## Notes
- **Planner seed ("Project toolshop-seed not found").** Cause: the playwright-test MCP server reads `playwright.config.ts` once, at start-up, and the running server was started before the framework restructure. A fresh `npx playwright run-test-mcp-server` in this workspace lists `toolshop-seed`, and `planner_setup_page` (project `toolshop-seed`, seed `products/toolshop/seed.spec.ts`) succeeds. Fix: reconnect the server (Claude Code: `/mcp` → playwright-test → Reconnect; VS Code: "MCP: List Servers" → playwright-test → Restart). Until then, exploration uses the Playwright MCP browser.
- **Test ids in the MCP browser.** The MCP browser uses Playwright's default `data-testid`. Toolshop uses `data-test`, so use `locator('[data-test=…]')` there; the framework sets `testIdAttribute: 'data-test'`.

## Definition of Done
- [x] AC1–AC3 each have one happy-path test case
- [x] Automated tests pass on Chromium (AC1 with `--repeat-each=2`; AC2/AC3 once, to keep to 1 order)
- [x] `npm run test:unit` (layout rules and tag lint) stays green
- [x] Short run summary recorded
