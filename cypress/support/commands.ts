import type { AuthResponse } from './types';

// ─────────────────────────────────────────────────────────────────────────────
// cy.loginViaApi
// ─────────────────────────────────────────────────────────────────────────────
// Authenticates directly against the /auth/login REST endpoint rather than
// navigating the login UI.  The strategy is deliberate:
//
//   1. Login UI tests belong in their own dedicated spec.  Every other spec
//      that simply NEEDS an authenticated session wastes cycles by clicking
//      through the same form — that's not a test, it's friction.
//
//   2. A cy.request round-trip takes ~200 ms vs. the 1–3 s required to load
//      the login page, type credentials, and handle the redirect.  In a suite
//      of 50 tests, that headroom compounds into minutes of saved CI time.
//
//   3. UI-driven logins carry a failure surface (network blip, animation
//      timing, DOM structure change) that has nothing to do with the business
//      logic under test.  Removing them reduces false negatives.
//
// The token returned by the API is set as a browser cookie named "token" so
// that subsequent page visits and XHR calls made by the SPA are authenticated.
// It is also wrapped as a Cypress alias (@authToken) for any test that needs
// the raw value in a .then() chain.
// ─────────────────────────────────────────────────────────────────────────────
Cypress.Commands.add('loginViaApi', (username: string, password: string): void => {
  cy.request<AuthResponse>({
    method: 'POST',
    url: '/auth/login',
    body: { username, password },
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    failOnStatusCode: true,
    log: true,
  }).then((response) => {
    expect(response.status).to.eq(200, 'Auth endpoint must return 200 OK');
    expect(response.body, 'Response body must contain a token field')
      .to.have.property('token')
      .and.be.a('string')
      .and.not.be.empty;

    const { token } = response.body;

    // Persist as a browser cookie so the SPA attaches it on every in-browser
    // request after cy.visit() — mirrors what the real login page does.
    cy.setCookie('token', token, {
      path: '/',
      httpOnly: false,
      secure: false,
    });

    // Alias lets downstream .then() chains read the token without another
    // cy.getCookie() call.
    cy.wrap(token).as('authToken');
  });
});
