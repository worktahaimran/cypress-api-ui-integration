import type { AuthResponse } from './types';

/**
 * Authenticates directly against the /auth/login REST endpoint rather than
 * navigating the login UI. Skips UI friction, saves ~1–3 s per test, and
 * eliminates false negatives caused by login-page timing or DOM changes.
 *
 * Sets the returned token as a `token` browser cookie (mirrors real login)
 * and exposes it as a `@authToken` alias for downstream `.then()` chains.
 */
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

    cy.setCookie('token', token, {
      path: '/',
      httpOnly: false,
      secure: false,
    });

    cy.wrap(token).as('authToken');
  });
});
