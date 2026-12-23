# SCRUM-101 Demo – Run Summary

- **Date:** 2026-12-23
- **Environment:** http://45.77.169.70:4200 (shared Toolshop), Chromium (`toolshop-regression`, `toolshop-integration`), Playwright 1.66.1
- **Workflow:** run without the planner, generator and healer agents. The `playwright-test` MCP server was not loaded in the session, so the pages were explored with the Playwright browser MCP and the tests were run from the terminal.

## AC → TC → File

| AC | TC | File | Order |
|---|---|---|---|
| AC1 | TC-1.1 | `products/toolshop/specs/regression/cart/add-to-cart-demo.spec.ts` | no |
| AC2 | TC-2.1 | `products/toolshop/specs/integration/orders/guest-checkout-demo.spec.ts` | no |
| AC3 | TC-3.1 | `products/toolshop/specs/integration/orders/guest-checkout-demo.spec.ts` | yes (1 order) |

## Results

| Run | Passed | Failed | Skipped | Duration |
|---|---|---|---|---|
| `--project=unit` (layout rules, tag lint) | 22 | 0 | 0 | 1.2 s |
| Both demo files, Chromium | 3 | 0 | 0 | 8.4 s |
| AC1 file, `--repeat-each=2` | 2 | 0 | 0 | 5.3 s |

- **Healing:** none. All tests passed on the first run.
- **Defects:** none. Exploration and the tests matched the story.
- **Note:** the Country option for NL is labelled "Netherlands (the)". The framework selects it by value `NL`.
- **Orders placed:** 1 (TC-3.1). Exploring the pages stopped before "Confirm".

## Time per Step (budget 5–10 min)

| Step | Approx. time |
|---|---|
| 1. Read the story | < 1 min |
| 2. Plan with exploration | ~3 min |
| 3. Generate and run the unit checks | ~2 min |
| 4. Run (no heal needed) | ~1 min |
| 5. Run summary | < 1 min |

The times are approximate and were not measured with a timer.

## Definition of Done (from the story)

- [x] AC1–AC3 each have one happy-path test case
- [x] Automated tests pass on Chromium (`--repeat-each=2` green for AC1. The order test runs once to keep to 1 order per run.)
- [x] `npm run test:unit` (layout rules and tag lint) stays green
- [x] Short run summary (passed/failed, duration) recorded
