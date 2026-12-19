---
name: toolshop-playwright-framework
description: How to plan, write, run and heal Playwright tests in this repo's framework (shared/ + products/toolshop/, page objects with elements = {}, the ui.toolshop.<page> registry, the toolshop fixture, CheckoutFlow, tags and annotations). Use it before creating or changing any test, page object, flow, fixture, model or helper, and before healing a failing test.
---

# Toolshop Playwright framework

The full design is in `specs/FRAMEWORK-GUIDE.md`, and the checks are in `specs/DEFINITION_OF_DONE.md`. Where this skill and those files disagree, they win. This skill is the short version an agent needs.

## Layout

```
playwright.config.ts          combines the projects only: foundation, unit, and each product's projects
.env.example                  every key name; local values go in .env (gitignored)
shared/                       code used by more than one product; never imports from products/
  config/                     load-env, Env, GlobalVars, Wait, base-url guard, tags.config (tc(), lintTest)
  fixtures/                   ui.fixture (createUiTest), network.fixture (API health), capture.fixture (screenshot on failure)
  pages/                      base.page (BasePage), page-loader (lazy registry)
  utils/services/             logger.service (Logger)
  foundation/                 app-free browser smoke (project `foundation`)
  product.ts                  ProductDefinition
products/index.ts             the registered products
products/toolshop/
  projects.ts                 toolshop-regression(-firefox), toolshop-integration(-firefox), toolshop-seed, plus the definition
  seed.spec.ts                seed for the planner and generator agents
  fixtures/toolshop.fixture.ts  the ONE import of every spec: test, expect
  pages/                      *.page.ts, toolshop.index.ts, pages.registry.ts, toolshop-base.page.ts
  components/                 header.component.ts (cart link, badge), toast.component.ts
  flows/checkout.flow.ts      the checkout journeys (CheckoutFlow)
  helpers/                    pure functions: price.helper, catalogue.helper
  services/                   outside systems: catalogue.service (API)
  models/                     *.model.ts (types), *.template.ts (factories), *.const.ts (messages, URLs, ToolshopVars)
  specs/regression/<domain>/  cart, auth, guest, billing, payment
  specs/integration/<boundary>/ orders (each test places a real order)
  unit/                       unit tests of pure helpers (project `unit`)
scripts/unit/                 layout rules (structure.spec), tag check (tag-lint.spec), framework unit tests
specs/                        the test plan, FRAMEWORK-GUIDE.md, DEFINITION_OF_DONE.md
```

Imports are relative and go down only: specs → fixtures → flows → pages → components → models, helpers and services → shared. `scripts/unit/structure.spec.ts` enforces this.

## Where a new thing goes

| Need | File |
|---|---|
| A screen | `products/toolshop/pages/<name>.page.ts`, plus one line in `toolshop.index.ts`: `export { XPage as xPage } from './x.page';` |
| A UI block on several screens | `products/toolshop/components/<name>.component.ts`, composed in `toolshop-base.page.ts` or a page |
| A multi-step journey | a method on `CheckoutFlow`, or a new `products/toolshop/flows/<name>.flow.ts` exposed as a fixture |
| Test data | `models/<entity>.model.ts` (type) and `models/<entity>.template.ts` (`create<Entity>(overrides)`) |
| An exact message, label list or URL | `models/checkout-messages.const.ts`, `models/toolshop-urls.const.ts` |
| An environment key | `.env.example`, read in `models/toolshop-vars.const.ts` (product) or `shared/config/` (common) |
| A pure function | `helpers/<purpose>.helper.ts`, with a unit test in `products/toolshop/unit/` |
| A call to an outside system | `services/<domain>.service.ts` |
| A test | `specs/regression/<domain>/<feature>.spec.ts` (at most about 10 tests per file) |

## Page object rules

```ts
export class CartPage extends ToolshopBasePage {          // constructor takes Page only (inherited)
  elements = {
    cartTotalText: () => this.page.getByTestId('cart-total'),
    productRow: (name: string) => this.page.getByRole('row').filter({ has: … }),
  };
  async changeQuantity(name: string, quantity: number): Promise<void> { … }   // actions, no assertions
}
```

- Every locator is a lazy arrow function in `elements`. Name it `<purpose><ElementType>`: `proceedButton`, `emailInput`, `totalText`, `methodSelect`.
- Use locators in this order: `getByRole` → `getByLabel` → `getByPlaceholder`/`getByText` → `getByTestId` (Toolshop's `data-test`). A CSS `locator()` needs a comment saying why. No bare `.nth()`.
- Page methods act; only flow methods named `expect…` assert.

## Writing a spec

```ts
import { tc } from '../../../../../shared/config/tags.config';
import { test, expect } from '../../../fixtures/toolshop.fixture';

test.describe('AC2 – Cart Review & Update (Step 1)', {
  tag: ['@toolshop', '@UI', '@cart', '@SCRUM-102'],
  annotation: [{ type: 'jira', description: 'SCRUM-102' }, { type: 'ac', description: 'AC2, BR4' }],
}, () => {
  test('TC-2.2: Changing a quantity updates line total, cart total and badge', tc('TC-2.2'), async ({ ui, checkout, catalogue }) => {
    // Arrange
    const [product] = await catalogue.inStock();
    await checkout.addToCart(product, 1, 1);
    await checkout.openCart();
    // Act
    await ui.toolshop.cartPage.changeQuantity(product.name, 3);
    // Assert
    await expect(ui.toolshop.cartPage.elements.cartTotalText()).toHaveText(money(lineTotal(product.price, 3)));
  });
});
```

- **Fixtures:**
  - `ui` (`ui.toolshop.<page>`)
  - `checkout` (CheckoutFlow)
  - `catalogue` (`inStock(n)`, `outOfStock()`: products from the API, never hard-coded ids)
  - `guest` (a unique guest)
  - `uniqueId`
  - `customer` (one demo account per browser) and `customers`
  - `page` only for `toHaveURL` or `waitForResponse`
- **Never** import from `@playwright/test`, call `page.getBy…`, `page.locator` or `page.goto`, or read `process.env` in a spec.
- **Tags:** on the describe, `@toolshop`, `@UI` or `@API`, a domain tag (`@cart @auth @guest @billing @payment @orders`) and `@SCRUM-<n>`. The tier goes on the test through `tc(id)`: `@regression` by default, `tc(id, { tier: '@smoke' })` for the main positive case of a feature. Use `@auth` on any test that types credentials.
- **Annotations:** `jira` and `ac` on the describe, `tc` on the test (`tc()` adds it). The title starts with the TC id: `TC-<plan id>: <behaviour in sentence case>`.
- **Known defects:**
  - Assert the behaviour the user story asks for.
  - Wrap the test in `test.fail()` with `tc(id, { issue: 'DEF-xx: …' })`, so it turns red when the bug is fixed.
  - `test.fixme` only with a written reason.
  - `@quarantine` (flaky) needs an `issue` annotation.
- **Waits:** use `Wait.*` (`shared/config/timeout.config.ts`). Never `waitForTimeout`, never a bare number. Poll with `expect.poll` or `expect(…).toPass`.

## Commands

| Want | Command |
|---|---|
| Checks that need no app (typecheck, unit tests including layout and tag rules, foundation) | `npm run preflight` |
| Toolshop on Chromium / Firefox | `npm run test:toolshop` / `npm run test:toolshop:firefox` |
| Smoke | `npm run test:toolshop:smoke` |
| Tag and annotation check | `npm run lint:tags` |
| One file | `npx playwright test products/toolshop/specs/regression/cart/cart.spec.ts --project=toolshop-regression` |
| Stability | `npx playwright test <spec> --project=toolshop-regression --repeat-each=3` |

`npm run typecheck` needs TypeScript (`npm i -D typescript`) in this workspace.

In the course repo (`playwright-workshop`), `playwright.config.ts` is the course template, which the grader compares, so do not change it. The framework has its own config, `playwright.toolshop.config.ts`. The npm scripts above already pass it; for a direct command, add `-c playwright.toolshop.config.ts`.

## Rules of the shared environment (SCRUM-102)

- The Toolshop host is shared by the whole cohort. Never change demo account passwords or profiles. Never send wrong passwords to demo accounts (use `createUnknownEmail()`). No load or security tests. Every test makes its own data (unique guest).
- Never run against `qa.kms-velox.com` or `staging.kms-velox.com`. `assertAllowedHost` refuses them.
- Do not change `retries`, `workers` or timeouts in `playwright.config.ts` or in `projects.ts`.
- Never weaken an assertion that matches the user story to make a test pass. A real defect gets `test.fail()` and an `issue`, and goes into the report.
- Integration specs place real orders: run them only when needed.

## Definition of Done (short)

1. `npm run preflight` is green: types, layout rules, tag check, foundation.
2. New and changed specs pass with `--repeat-each=3` on `toolshop-regression`.
3. Every AC maps to a test (`AC → TC → file` table in the PR).
4. Break each new test once to see it go red, then revert.
