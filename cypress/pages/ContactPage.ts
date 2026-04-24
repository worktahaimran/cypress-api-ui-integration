import type { ContactPayload } from '../support/types';

/**
 * Page Object for the homepage Contact Us form.
 *
 * Selectors use ID attributes (#name, #email, etc.) — stable across React
 * re-renders because they are set explicitly in the component JSX. All methods
 * return Cypress.Chainable so callers can chain assertions without boilerplate.
 */
export class ContactPage {
  private readonly sel = {
    section:         '#contact',
    name:            '#name',
    email:           '#email',
    phone:           '#phone',
    subject:         '#subject',
    description:     '#description',
    submit:          '#submitContact',
    successBanner:   '.contact',
    validationAlert: '.alert',
  } as const;

  scrollToForm(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.sel.section).scrollIntoView();
  }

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

  submit(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.sel.submit).click();
  }

  /**
   * Scrolls to the contact form, fills every field from `payload`, and submits.
   * Centralises locator details so spec files stay readable and repetition is eliminated.
   */
  fillAndSubmit(payload: ContactPayload): void {
    this.scrollToForm();
    this.fillName(payload.name);
    this.fillEmail(payload.email);
    this.fillPhone(payload.phone);
    this.fillSubject(payload.subject);
    this.fillDescription(payload.description);
    this.submit();
  }

  getSuccessMessage(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.sel.successBanner);
  }

  getValidationAlert(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.sel.validationAlert);
  }
}
