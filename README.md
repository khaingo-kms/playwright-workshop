# Playwright Workshop for QA

Course repository for the KMS QC Guild **Playwright Workshop for QA** — 6 sessions that take you from manual testing to writing, running and maintaining Playwright UI and API tests.

| | |
|---|---|
| Playwright | **1.65.1** (pinned — don't upgrade during the course) |
| Language | TypeScript |
| Node.js | current LTS, **22 or newer** |
| Practice app | Toolshop — <http://45.77.169.70:4200> |
| API docs (Swagger) | <http://45.77.169.70:8091/api/documentation> |

## Practice app: Toolshop

Our own deployment of Testsmith's open-source [practice-software-testing](https://github.com/testsmith-io/practice-software-testing), a web shop built for practising test automation. It has a web UI and a documented REST API, and its elements carry stable `data-test` attributes (this repo's config sets `testIdAttribute: 'data-test'`).

Demo accounts (from the upstream README):

| Role | Email | Password |
|---|---|---|
| Admin | admin@practicesoftwaretesting.com | welcome01 |
| Customer | customer@practicesoftwaretesting.com | welcome01 |
| Customer | customer2@practicesoftwaretesting.com | welcome01 |
| Customer | customer3@practicesoftwaretesting.com | pass123 |

The site is **shared by the whole cohort** and its data is reset before every session. Please don't change these accounts' passwords, and don't run load or security tests against it. Tests should create their own data rather than rely on what someone else left behind.

## Pre-work (before Session 1)

1. Install **Node.js** (current LTS), **Git**, **VS Code** and the VS Code extension **Playwright Test for VSCode**.
2. Get your own copy of this repo (your instructor will tell you whether to fork it or use it as a template), clone it, and install:
   ```bash
   npm ci
   npx playwright install --with-deps chromium firefox
   ```
3. Run the smoke test — it must be green:
   ```bash
   npx playwright test smoke
   ```
4. Do the TypeScript exercises in `prework/exercises.ts`, then check them:
   ```bash
   npm run prework
   ```
   To pass: at least **12 of 15** exercises, and **all** async/await exercises (11–15).

## Agentic QA setup: Playwright MCP server and Playwright Test Agents

The agentic QA workflow (planner, generator and healer agents) needs two MCP servers: **playwright** (a browser the agent drives) and **playwright-test** (runs the seed test and the specs). Do these steps once per clone, from the repo root.

1. **Add the Playwright MCP server** to your client, using the standard configuration:
   ```json
   {
     "mcpServers": {
       "playwright": {
         "command": "npx",
         "args": ["@playwright/mcp@latest"]
       }
     }
   }
   ```
   - Claude Code: put it in `.mcp.json` in the repo root, or run `claude mcp add playwright npx @playwright/mcp@latest`.
   - VS Code (Copilot): put it in `.vscode/mcp.json`, under `"servers"` instead of `"mcpServers"`.
   - Never commit `.mcp.json`: it can hold tokens (for example a GitHub MCP server).

2. **Add the Playwright Test Agents**, with the seed project of the framework:
   ```bash
   npx playwright init-agents --loop=claude -c playwright.toolshop.config.ts --project=toolshop-seed
   npx playwright init-agents --loop=vscode -c playwright.toolshop.config.ts --project=toolshop-seed
   ```
   - `--loop=claude` writes `.claude/agents/playwright-test-{planner,generator,healer}.md` and adds the playwright-test server to `.mcp.json`.
   - `--loop=vscode` writes `.github/agents/playwright-test-*.agent.md` and `.vscode/mcp.json`.
   - `-c playwright.toolshop.config.ts` lets the command find the `toolshop-seed` project; the course `playwright.config.ts` does not have it.

3. **Keep the Toolshop customisations.** `init-agents` overwrites the agent files with the generic versions. The agents in `.github/agents/` are customised for the framework: they read `.github/skills/toolshop-playwright-framework/SKILL.md` and `specs/FRAMEWORK-GUIDE.md`, use the seed `products/toolshop/seed.spec.ts`, and follow the framework's heal rules. If the agents already exist, run `init-agents` in a scratch copy and compare first, or copy the customised body back afterwards. In Claude Code the generator also needs the `Edit`, `MultiEdit` and `Write` tools.

4. **Restart the MCP servers.** The playwright-test server reads the Playwright config only when it starts, so restart it after `init-agents` and after any change to the projects.
   - Claude Code: `/mcp`, then reconnect **playwright** and **playwright-test** (approve the project servers when asked); `/agents` lists the three agents.
   - VS Code: Command Palette → **MCP: List Servers** → start **playwright**, restart **playwright-test**.
   - If the planner still says "Project toolshop-seed not found", an old playwright-test process is still running: reload the window or restart the session.

5. **Check the setup.** Ask the planner to call `planner_setup_page` with project `toolshop-seed` and seed `products/toolshop/seed.spec.ts`. It must answer "Paused at end of test. ready for interaction". Then run a workflow: [QAEnd2EndDemoPromptFile-SCRUM-101.md](.github/agents/user-stories/QAEnd2EndDemoPromptFile-SCRUM-101.md) (happy-path demo, 5–10 minutes) or [QAEnd2EndPromptFile.md](.github/agents/user-stories/QAEnd2EndPromptFile.md) (full SCRUM-102 run).

## Project layout

```
playwright-workshop/
  tests/
    smoke.spec.ts          pre-work smoke test
    session-1/             in-class exercises (ex1–ex4) and homework for Session 1
    session-2/             broken suite (ex1–ex2), ex3, and homework for Session 2
  homework/session-N/      homework brief for each session: test cases + scoring
  prework/                 TypeScript exercises + auto-grader
  docs/review-checklist.md what reviewers look for (grows each session)
  scripts/selfcheck.mjs    run the grader's automatic checks yourself
  playwright.config.ts     browsers, baseURL, reporters — the course template
  .github/workflows/       CI: runs on every pull request
```

## Everyday commands

| Command | What it does |
|---|---|
| `npx playwright test` | Run all tests (Chromium and Firefox), headless |
| `npx playwright test session-1` | Run one folder or file |
| `npx playwright test -g "log in"` | Run tests whose name matches |
| `npx playwright test --headed` | Watch the browser |
| `npx playwright test --project=chromium` | One browser only |
| `npm run test:ui` | UI mode — step through tests, pick locators |
| `npm run report` | Open the last HTML report |
| `npx playwright codegen http://45.77.169.70:4200` | Record clicks to discover locators |
| `npm run selfcheck` | The grader's automatic checks, before you submit |

To point tests at another Toolshop instance, copy `.env.example` to `.env` and change `BASE_URL`.

## In-class exercises

Each hands-on exercise is a file in `tests/session-<N>/`. The test starts as `test.fixme` with TODO comments:
change it to `test`, fill in the steps, and run it.

| Session 1 exercise | File |
|---|---|
| 1 — Login | `tests/session-1/ex1-login.spec.ts` |
| 2 — Search | `tests/session-1/ex2-search.spec.ts` |
| 3 — Filter by category | `tests/session-1/ex3-filter.spec.ts` |
| 4 — Locator review (rewrite brittle locators) | `tests/session-1/ex4-locator-review.spec.ts` |

| Session 2 exercise | File |
|---|---|
| 1 — Read the failures (diagnose, don't fix) | `tests/session-2/broken/` |
| 2 — Fix the timing flakes | the three timing tests in `tests/session-2/broken/` (account, cart, search) — run them with `-g "log in\|confirmation\|only pliers"` |
| 3 — Strengthen weak assertions | `tests/session-2/ex3-weak-assertions.spec.ts` |
| 4 — Find the failure in the evidence | any failing ex3 test, run with `--trace on` |

The Session 2 broken suite starts as `test.describe.fixme` so it doesn't break CI: change it to `test.describe` to run it.

Fell behind? Ask the instructor — reference solutions are shared after the exercise, not before.

## Homework and grading

- Homework for session *N* is in `homework/session-N/`. Submit it as a **pull request from branch `hw/sN`** in your copy of this repo, **48 hours before the next session**.
- Run `npm run selfcheck` first: it compiles, lints (missing `await`, hard waits, `test.only`…), scans and runs your tests in random order.
- Grading: automatic checks → a run against a fresh Toolshop → AI review against the session rubric with file:line evidence → **instructor approval**. Feedback arrives as a comment on your pull request within 24 hours of the deadline.
- Don't change `playwright.config.ts` retries or timeouts to make tests pass — the grader compares it with the course template.

## Agentic QA demo: SCRUM-101 (happy-path checkout)

A short end-to-end run of the agentic QA workflow (planner → generator → healer agents with the Playwright MCP servers), sized for a 5–10 minute live demo. It uses the `shared/` + `products/toolshop/` framework, which runs with its own config: `playwright.toolshop.config.ts`.

| | |
|---|---|
| User story | [SCRUM-101-toolshop-checkout-demo.md](.github/agents/user-stories/SCRUM-101-toolshop-checkout-demo.md): 3 ACs, guest only, happy path only |
| Prompt file | [QAEnd2EndDemoPromptFile-SCRUM-101.md](.github/agents/user-stories/QAEnd2EndDemoPromptFile-SCRUM-101.md) |
| Test plan | [specs/toolshop-checkout-demo-test-plan.md](specs/toolshop-checkout-demo-test-plan.md) |
| Run report | [reports/SCRUM-101-demo-run.md](reports/SCRUM-101-demo-run.md) |

| AC | TC | Spec |
|---|---|---|
| AC1 Add to cart | TC-1.1 | `products/toolshop/specs/regression/cart/add-to-cart-demo.spec.ts` |
| AC2 Guest checkout and billing address | TC-2.1 | `products/toolshop/specs/integration/orders/guest-checkout-demo.spec.ts` |
| AC3 Cash on Delivery and order confirmation | TC-3.1 | same file; the only test that places an order |

Run the demo tests (Chromium):

```bash
npx playwright test -c playwright.toolshop.config.ts --project=toolshop-regression --project=toolshop-integration --grep @SCRUM-101
```

Latest run (2026-12-19, Toolshop at 45.77.169.70):

- **3 of 3 passed** in 8 s, with no healing needed and no defects found. The AC1 spec also passed with `--repeat-each=2`, and the 22 framework unit checks (`npm run test:unit`) pass.
- The whole workflow, from reading the story to the commit, took **about 3–4 minutes**.
- Each run places **one order** (TC-3.1). Keep it that way on the shared site.

Before a demo, reconnect the playwright-test MCP server (`/mcp`) so the planner picks up the `toolshop-seed` project. In the MCP browser, use `locator('[data-test=…]')`, because its `getByTestId` reads `data-testid`.

## Rules of thumb

- Prefer `getByRole` → `getByLabel` → `getByPlaceholder`/`getByText` → `getByTestId`; CSS/XPath only as a last resort.
- Every action and assertion needs `await`.
- No `page.waitForTimeout()` — wait for a condition instead.
- [playwright.dev](https://playwright.dev) is the reference. Many online tutorials show outdated APIs.
