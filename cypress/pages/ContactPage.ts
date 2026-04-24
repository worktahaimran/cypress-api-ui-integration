import type { ContactPayload } from '../support/types';

// ─────────────────────────────────────────────────────────────────────────────
// ContactPage — Page Object Model for the homepage Contact Us form.
//
// Selector strategy:
//   Primary:  ID attributes (#name, #email, …) — stable across React re-renders
//             because they are set explicitly in the component JSX.
//   Fallback: data-testid attributes if the team adopts them in future.
//
// No arbitrary cy.wait() calls.  Every method returns a Cypress.Chainable so
// callers can chain assertions directly without additional boilerplate.
// ─────────────────────────────────────────────────────────────────────────────
export class ContactPage {
  private readonly sel = {
    section:     '#contact',
    name:        '#name',
    email:       '#email',
    phone:       '#phone',
    subject:     '#subject',
    description: '#description',
    submit:      '#submitContact',
    // The success banner that appears after a valid submission
    successBanner: '.contact',
    // Bootstrap .alert block rendered for validation failures
    validationAlert: '.alert',
  } as const;

  // ── Navigation ───────────────────────────────────────────────────────────

  scrollToForm(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.sel.section).scrollIntoView();
  }

  // ── Field interactions ───────────────────────────────────────────────────

  fillName(value: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.sel.name).should('be.visible').clear().type(value);
  }

  fillEmail(value: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.sel.email).should('be.visible').clear().type(value);
  }

  fillPhone(value: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.sel.phone).should('be.visible').clear().type(value);
  }

  fillSubject(value: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.sel.subject).should('be.visible').clear().type(value);
  }

  fillDescription(value: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.sel.description).should('be.visible').clear().type(value);
  }

  // ── Actions ───────────────────────────────────────────────────────────────

  submit(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.sel.submit).click();
  }

  // Composite helper: scrolls to the form, fills all fields, and submits.
  // Using a single method call keeps spec files readable and removes repetition
  // when the same payload must be submitted across multiple test contexts.
  fillAndSubmit(payload: ContactPayload): void {
    this.scrollToForm();
    this.fillName(payload.name);
    this.fillEmail(payload.email);
    this.fillPhone(payload.phone);
    this.fillSubject(payload.subject);
    this.fillDescription(payload.description);
    this.submit();
  }

  // ── Assertions ────────────────────────────────────────────────────────────

  getSuccessMessage(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.sel.successBanner);
  }

  getValidationAlert(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.sel.validationAlert);
  }
}
