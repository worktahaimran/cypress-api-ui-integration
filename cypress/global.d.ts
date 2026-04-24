// Augments the Cypress namespace so TypeScript provides correct intellisense
// and compile-time type checking for every custom command added in commands.ts.
//
// Rule: every Commands.add() call must have a matching signature here.
// Failing to keep these in sync produces `Property 'X' does not exist` errors
// at compile time — which is exactly the feedback loop we want.

export {};

declare global {
  namespace Cypress {
    interface Chainable {
      /**
       * Authenticates against the `/auth/login` REST endpoint and stores the
       * resulting session token as a browser cookie (`token`) for subsequent
       * navigations and `cy.request` calls.
       *
       * Also sets a `@authToken` alias on the Cypress subject chain for tests
       * that need the raw token value in a `.then()` callback.
       *
       * @param username - Admin username configured in `cypress.env.json` or CI secrets
       * @param password - Admin password configured in `cypress.env.json` or CI secrets
       *
       * @example
       * cy.loginViaApi(Cypress.env('adminUsername'), Cypress.env('adminPassword'));
       * cy.getCookie('token').should('exist');
       */
      loginViaApi(username: string, password: string): Chainable<void>;
    }
  }
}
