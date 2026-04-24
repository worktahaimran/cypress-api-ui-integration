# Restful-Booker Platform — Enterprise Cypress E2E Framework

A production-grade test automation framework for the [Restful-Booker Platform](https://automationintesting.online), built with Cypress and TypeScript, following modern QA architecture principles.

---

## Architecture Overview

```
cypress/
├── e2e/
│   └── contact-and-booking.cy.ts   # Spec: stubbing + blended E2E
├── fixtures/
│   └── mock-rooms.json             # Controlled API fixture data
├── pages/
│   └── ContactPage.ts              # Page Object for the contact form
├── support/
│   ├── commands.ts                 # Custom Cypress commands (cy.loginViaApi)
│   ├── e2e.ts                      # Global support bootstrap
│   └── types.ts                    # Shared TypeScript interfaces
└── global.d.ts                     # Cypress namespace augmentation
.github/workflows/
└── cypress-pipeline.yml            # CI: typecheck → E2E on PR to main
cypress.config.ts
tsconfig.json
package.json
```

---

## Why Cypress for API/UI Boundary Testing

Most automation frameworks treat the browser and the API as separate concerns that require different toolchains — Selenium or Playwright for the UI, Postman or pytest for the API. This split creates coordination overhead: two runner processes, two result streams, two places to manage credentials, and two mental models for engineers reviewing failures.

Cypress collapses this boundary. Its `cy.request` command operates in the same event loop as the browser, meaning a single test can:

1. **Set up state via the API** — create fixtures, authenticate, seed data — before a pixel is rendered.
2. **Drive the UI** — interact with forms, assert visual feedback, validate accessibility attributes.
3. **Verify persistence via the API** — read back from the server to confirm the UI submitted the correct payload and the backend stored it correctly.

This is the pattern used in `contact-and-booking.cy.ts` (Suite 2): the contact form is submitted through real browser interactions, then the admin REST endpoint is queried to confirm the exact payload made it into the message store. Pure UI testing cannot make this guarantee — it can only assert that the browser *showed* a success message, not that the backend *received* the data.

Cypress's architecture also makes it the natural choice for **intercept-based contract testing** (`cy.intercept`). Because Cypress acts as a proxy between the browser and the network, it can intercept, inspect, stub, or delay any HTTP request at the test layer — without modifying application code or deploying a separate mock server.

---

## Strategic Rationale: cy.request for Setup and Teardown

### The problem with UI-driven setup

Consider a test that validates a booking confirmation email. A naïve implementation logs in via the UI, navigates to the room listing, selects a room, fills the date picker, submits the booking form, and *then* asserts the email. The booking flow itself is not under test — it is friction.

The consequences:

- **Slower suites.** Each UI login takes 1–3 s. Across a suite of 40 tests that each need an authenticated session, that is 40–120 s wasted on setup that has nothing to do with the assertions.
- **Fragile prerequisites.** If the date picker has an animation regression, every test that uses UI-driven booking setup fails — including tests that have nothing to do with date pickers.
- **Obscured failures.** A test named `"should show booking confirmation email"` fails in the setup phase with `cy.get('#date-picker').should('be.visible')` timing out. The failure report is misleading; the confirmation email logic was never even exercised.

### The solution

`cy.loginViaApi` authenticates via `POST /auth/login` in ~200 ms and stores the token as a browser cookie. The application SPA treats this cookie identically to a real login — it is the same cookie the login page would set. The test is now free to navigate directly to the page under test on the first `cy.visit()` call.

The rule of thumb: **use `cy.request` for any state that must exist before the assertion phase**. Use the UI only for the specific interaction being tested.

---

## How Stubbing Prevents Flaky Tests

A test is flaky when it can fail for reasons unrelated to the code under test. The most common source of flakiness in UI tests against real backends is data drift: the database is in an unexpected state (a prior test run left records, a developer seeded staging manually, a cron job ran between test cases).

`cy.intercept()` eliminates this entire category of failure for tests that validate UI rendering logic.

```typescript
cy.intercept('GET', '**/room/**', { fixture: 'mock-rooms.json' }).as('getRooms');
cy.visit('/');
cy.wait('@getRooms');
cy.contains('STUB-ALPHA').should('be.visible');
```

The room cards the browser renders come exclusively from `mock-rooms.json`. The test result is deterministic regardless of:

- What rooms are in the live database
- Whether the backend is deployed or undergoing maintenance
- Whether a previous test created or deleted room records
- Network latency to the API server

This is the correct tool for **frontend component and rendering tests**. When the question is "does the UI correctly display data it receives from the API?", the API response should be controlled input — not an external variable.

Stubbing should *not* replace end-to-end tests that need to validate real data flows. Suite 2 in this framework deliberately avoids stubbing because it is testing whether data persists through the full stack: browser → HTTP → server → database → admin API.

---

## Getting Started

### Prerequisites

- Node.js 20 LTS or later
- npm 10 or later

### Install

```bash
npm install
```

### Run tests (headless)

```bash
npm run cy:run
```

### Open interactive runner

```bash
npm run cy:open
```

### Type-check without running tests

```bash
npm run typecheck
```

---

## Environment Configuration

Credentials are read from `Cypress.env()`. For local development, create a `cypress.env.json` at the project root (git-ignored):

```json
{
  "adminUsername": "admin",
  "adminPassword": "password"
}
```

In CI, inject as repository secrets mapped to the `CYPRESS_` prefix (see `.github/workflows/cypress-pipeline.yml`).

---

## CI/CD Pipeline

The GitHub Actions workflow (`.github/workflows/cypress-pipeline.yml`) enforces a two-stage gate on every pull request to `main`:

| Stage | Tool | Purpose |
|---|---|---|
| `typecheck` | `tsc --noEmit` | Reject PRs with TypeScript errors before spending CI minutes on browser launch |
| `cypress-e2e` | `cypress-io/github-action@v6` | Full spec run in headless Chrome; screenshots uploaded as artifacts on failure |

The pipeline uses `wait-on` to poll the target URL before launching specs, converting infrastructure outages into a clear "site unreachable" failure rather than confusing assertion errors.

---

## Design Principles

| Principle | Implementation |
|---|---|
| No arbitrary `cy.wait(ms)` | All waits are bound to named routes (`cy.wait('@alias')`) or DOM conditions (`.should('be.visible')`) |
| No UI login in non-auth specs | `cy.loginViaApi` sets the session cookie via `cy.request` in ~200 ms |
| Stable selectors | ID attributes (`#name`, `#submitContact`) preferred; no positional selectors (`nth-child`) |
| Type safety everywhere | All custom commands typed in `global.d.ts`; all API responses typed in `types.ts` |
| Single source of truth for locators | Selectors live in Page Objects; specs contain only assertions and data |
| Deterministic fixture data | Mock room names (`STUB-ALPHA`, `STUB-BETA`, `STUB-GAMMA`) are unique strings that cannot exist in the live database |
