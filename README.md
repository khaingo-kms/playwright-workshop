# Playwright Workshop for QA – Session 6: Agentic AI QA Workflow

Session 6 of the KMS QC Guild **Playwright Workshop for QA**. It takes a user story to committed, passing Playwright tests with three AI agents (planner → generator → healer) driven by the Playwright MCP servers, on a structured test framework for the Toolshop practice app.

| | |
|---|---|
| Playwright | **1.65.1** (pinned — don't upgrade during the course) |
| Language | TypeScript |
| Node.js | current LTS, **22 or newer** |
| Practice app | Toolshop — <http://45.77.169.70:4200> |
| API docs (Swagger) | <http://45.77.169.70:8091/api/documentation> |
| Branch | `qa/s6` |

## Practice app: Toolshop

Our own deployment of Testsmith's open-source [practice-software-testing](https://github.com/testsmith-io/practice-software-testing), a web shop built for practising test automation. It has a web UI and a documented REST API, and its elements carry stable `data-test` attributes (the framework sets `testIdAttribute: 'data-test'`).

Demo accounts (from the upstream README):

| Role | Email | Password |
|---|---|---|
| Customer | customer@practicesoftwaretesting.com | welcome01 |
| Customer | customer2@practicesoftwaretesting.com | welcome01 |

The site is **shared by the whole cohort** and its data is reset before every session. Don't change these accounts' passwords, and don't run load or security tests against it. Tests create their own data (a unique guest email per run), and order-placing tests are kept to a minimum: orders cannot be deleted.

## Getting started

```bash
npm ci
npx playwright install --with-deps chromium firefox
cp .env.example .env        # then fill in BASE_URL and the TEST_TOOLSHOP_* keys
npm run preflight           # type check, framework unit checks, foundation smoke: no app needed
```

`.env` is gitignored. `BASE_URL` is `http://45.77.169.70:4200`; the framework refuses the shared `qa.kms-velox.com` and `staging.kms-velox.com` hosts.

The framework runs with its own config, **`playwright.toolshop.config.ts`**. The course `playwright.config.ts` is the grader's template: don't change it, and add `-c playwright.toolshop.config.ts` to every plain `npx playwright` command (the `npm run test:*` scripts already do).

## Agentic QA setup: Playwright MCP server and Playwright Test Agents

The agentic QA workflow (planner, generator and healer agents) needs two MCP servers: **playwright** (a browser the agent drives) and **playwright-test** (runs the seed test and the specs). For a fresh setup, run these commands once per clone, from the repo root, after [Getting started](#getting-started). Use Claude Code, VS Code (Copilot), or both.

1. **Add the Playwright MCP server**, using the standard configuration (`npx @playwright/mcp@latest`).

   Claude Code: the `project` scope writes it to `.mcp.json` in the repo root.
   ```bash
   claude mcp add --scope project playwright -- npx @playwright/mcp@latest
   ```

   VS Code (Copilot): adds it to your VS Code user profile. If `code` is not found, run **Shell Command: Install 'code' command in PATH** from the Command Palette first.
   ```bash
   code --add-mcp '{"name":"playwright","command":"npx","args":["@playwright/mcp@latest"]}'
   ```

   The standard configuration, if you prefer to edit the file yourself (in `.vscode/mcp.json` the key is `"servers"` instead of `"mcpServers"`):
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

2. **Add the Playwright Test Agents** and the playwright-test MCP server, with the framework's seed project. `-c playwright.toolshop.config.ts` lets the command find the `toolshop-seed` project; the course `playwright.config.ts` does not have it.

   Claude Code: writes `.claude/agents/playwright-test-{planner,generator,healer}.md` and adds playwright-test to `.mcp.json`.
   ```bash
   npx playwright init-agents --loop=claude -c playwright.toolshop.config.ts --project=toolshop-seed
   ```

   VS Code (Copilot): writes `.vscode/mcp.json` with playwright-test. It also overwrites the agents in `.github/agents/`, which this repo has customised for Toolshop, so restore them right after.
   ```bash
   npx playwright init-agents --loop=vscode -c playwright.toolshop.config.ts --project=toolshop-seed
   git checkout -- .github/agents
   ```

3. **Apply the Toolshop customisations to the Claude Code agents.** `init-agents` writes generic agents. The ones in `.github/agents/` read the skill `.github/skills/toolshop-playwright-framework/SKILL.md` and `specs/FRAMEWORK-GUIDE.md`, use the seed `products/toolshop/seed.spec.ts`, and follow the framework's heal rules. This keeps the Claude Code header of each agent, takes the body from `.github/agents/`, and gives the generator the `Edit`, `MultiEdit` and `Write` tools (bash: macOS, Linux or Git Bash; safe to run twice):
   ```bash
   for a in planner generator healer; do
     f=.claude/agents/playwright-test-$a.md
     { awk 'f<2{print} /^---$/{f++}' "$f"; awk 'f>=2{print} /^---$/{f++}' .github/agents/playwright-test-$a.agent.md; } > "$f.tmp" && mv "$f.tmp" "$f"
   done
   perl -pi -e 's/^tools: Glob, Grep, Read, LS, (?!Edit)/tools: Glob, Grep, Read, LS, Edit, MultiEdit, Write, /' .claude/agents/playwright-test-generator.md
   ```

4. **Start or restart the MCP servers.** The playwright-test server reads the Playwright config only when it starts, so restart it after `init-agents` and after any change to the projects.
   ```bash
   claude mcp list        # playwright and playwright-test should show "Connected"
   ```
   - Claude Code: start a new session (or `/mcp` → reconnect **playwright** and **playwright-test**), approve the project servers when asked, and check that `/agents` lists the three agents.
   - VS Code: Command Palette → **MCP: List Servers** → start **playwright**, restart **playwright-test**.
   - If the planner says "Project toolshop-seed not found", an old playwright-test process is still running: reload the window or restart the session.

5. **Check the setup.** Ask the planner to call `planner_setup_page` with project `toolshop-seed` and seed `products/toolshop/seed.spec.ts`. It must answer "Paused at end of test. ready for interaction".

Never commit `.mcp.json`: it can hold tokens (for example a GitHub MCP server).

## The workflows

Each workflow is a prompt file that drives the agents step by step, from the user story to a commit on `qa/s6`.

| Prompt file | User story | Scope | Time |
|---|---|---|---|
| [QAEnd2EndDemoPromptFile-SCRUM-101.md](.github/agents/user-stories/QAEnd2EndDemoPromptFile-SCRUM-101.md) | [SCRUM-101](.github/agents/user-stories/SCRUM-101-toolshop-checkout-demo.md) – checkout demo | 3 ACs, happy path only, guest only, Chromium, 1 order | 5–10 min |
| [QAEnd2EndPromptFile.md](.github/agents/user-stories/QAEnd2EndPromptFile.md) | [SCRUM-102](.github/agents/user-stories/SCRUM-102-toolshop-checkout.md) – full checkout | all ACs: positive, negative and edge cases, Chromium and Firefox | longer |

The steps: read the story → plan with the **planner** (explores the app from the seed and saves `specs/<feature>-test-plan.md`) → generate with the **generator** (writes specs into the framework) → run and heal with the **healer** → write the report in `reports/` → commit and push to `qa/s6`.

### SCRUM-101 demo (happy-path checkout)

| | |
|---|---|
| Test plan | [specs/toolshop-checkout-demo-test-plan.md](specs/toolshop-checkout-demo-test-plan.md) |
| Run report | [reports/SCRUM-101-demo-run.md](reports/SCRUM-101-demo-run.md) |

| AC | TC | Spec |
|---|---|---|
| AC1 Add to cart | TC-1.1 | `products/toolshop/specs/regression/cart/add-to-cart-demo.spec.ts` |
| AC2 Guest checkout and billing address | TC-2.1 | `products/toolshop/specs/integration/orders/guest-checkout-demo.spec.ts` |
| AC3 Cash on Delivery and order confirmation | TC-3.1 | same file; the only test that places an order |

```bash
npx playwright test -c playwright.toolshop.config.ts --project=toolshop-regression --project=toolshop-integration --grep @SCRUM-101
```

Latest run (2026-12-19): **3 of 3 passed** in 6.5 s with no healing needed; the AC1 spec also passed with `--repeat-each=2`. The whole workflow took **about 3 minutes** and placed **one order** (TC-3.1).

### SCRUM-102 full checkout

| | |
|---|---|
| Test plan | [specs/toolshop-checkout-test-plan.md](specs/toolshop-checkout-test-plan.md) |
| Test report | [reports/SCRUM-102-checkout-test-report.md](reports/SCRUM-102-checkout-test-report.md): results, healing log, defects (DEF-…), environment issues (ENV-…) |
| Specs | `products/toolshop/specs/regression/{cart,auth,guest,billing,payment}/` and `products/toolshop/specs/integration/orders/` |

Known application defects are kept as `test.fail()` with an `issue` annotation, so they turn red the day the app is fixed. See the report for the details.

## Project layout

```
playwright-workshop/
  .github/
    agents/                       planner, generator and healer agents (customised for Toolshop)
    agents/user-stories/          user stories (SCRUM-101, SCRUM-102) and the workflow prompt files
    skills/toolshop-playwright-framework/   the framework skill the agents read first
  shared/                         framework code any product may use: config, fixtures, page loader, logger
  products/toolshop/
    pages/, components/           page objects (ui.toolshop.<page>) and the navbar/toasts
    flows/checkout.flow.ts        the checkout journey
    fixtures/toolshop.fixture.ts  the one import of every spec: ui, checkout, catalogue, guest, customer
    models/, helpers/, services/  data types and factories, pure functions, the product API client
    specs/regression/<domain>/    feature tests
    specs/integration/orders/     end-to-end tests that place an order
    seed.spec.ts                  seed test for the agents (project toolshop-seed)
  scripts/unit/                   framework checks: layout rules and tag lint
  specs/                          FRAMEWORK-GUIDE.md, DEFINITION_OF_DONE.md, test plans
  reports/                        run reports
  playwright.toolshop.config.ts   the framework's config
  playwright.config.ts            the course template — don't change it
```

How the framework fits together, and how to add a page, flow, fixture or test: [specs/FRAMEWORK-GUIDE.md](specs/FRAMEWORK-GUIDE.md). The checks a change must pass: [specs/DEFINITION_OF_DONE.md](specs/DEFINITION_OF_DONE.md).

## Everyday commands

| Command | What it does |
|---|---|
| `npm run preflight` | Type check, framework unit checks and foundation smoke (no app needed) |
| `npm run test:unit` | Framework layout rules and tag lint |
| `npm run lint:tags` | Tag lint only |
| `npm run test:toolshop` | All Toolshop tests on Chromium |
| `npm run test:toolshop:firefox` | All Toolshop tests on Firefox |
| `npm run test:toolshop:smoke` | Smoke tests only |
| `npx playwright test -c playwright.toolshop.config.ts --grep @SCRUM-101` | One ticket (add `--project=toolshop-regression --project=toolshop-integration` for Chromium only) |
| `npx playwright test -c playwright.toolshop.config.ts -g "TC-2.1:"` | One test by id |
| add `--headed`, `--debug` or `--repeat-each=2` | Watch, step through, or check stability (keep repeats low on order-placing specs) |
| `npm run report` | Open the last HTML report |

## Rules

- Work on `qa/s6`. Never commit to `main`, never force-push, and never commit `.env`, `.mcp.json`, `node_modules/`, `test-results/` or `playwright-report/`.
- Don't change `playwright.config.ts`, and don't raise retries or timeouts to make tests pass — the grader compares it with the course template.
- Never weaken an assertion that matches the user story, and never add `page.waitForTimeout()`. An application bug is a `test.fail()` with an issue, not a workaround.
- Specs use page objects and `CheckoutFlow`: no raw locators and no `page.goto()` in a spec.
- Prefer `getByRole` → `getByLabel` → `getByPlaceholder`/`getByText` → `getByTestId`; CSS only as a last resort, with a comment.
- In the Playwright MCP browser, `getByTestId` reads `data-testid`; for Toolshop use `locator('[data-test=…]')` there.
- [playwright.dev](https://playwright.dev) is the reference. Many online tutorials show outdated APIs.
