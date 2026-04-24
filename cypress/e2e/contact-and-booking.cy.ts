import { ContactPage } from '../pages/ContactPage';
import type {
  ContactPayload,
  MessagesApiResponse,
  RoomsApiResponse,
} from '../support/types';

const contactPage = new ContactPage();

describe('Room Display — API Boundary Stubbing', () => {
  beforeEach(() => {
    cy.intercept('GET', '**/room/**', {
      statusCode: 200,
      fixture: 'mock-rooms.json',
    }).as('getRooms');

    cy.visit('/');
  });

  it('should return stubbed fixture data instead of the live database payload', () => {
    cy.wait('@getRooms').then((interception) => {
      const body = interception.response?.body as RoomsApiResponse;

      expect(body.rooms).to.have.length(3);
      expect(body.rooms[0].roomid).to.eq(901);
      expect(body.rooms[1].roomid).to.eq(902);
      expect(body.rooms[2].roomid).to.eq(903);
    });
  });

  it('should render all 3 stubbed room cards in the UI', () => {
    cy.wait('@getRooms');

    cy.contains('STUB-ALPHA').should('be.visible');
    cy.contains('STUB-BETA').should('be.visible');
    cy.contains('STUB-GAMMA').should('be.visible');
  });

  it('should display the correct room types from the fixture', () => {
    cy.wait('@getRooms');

    cy.contains('Single').should('be.visible');
    cy.contains('Double').should('be.visible');
    cy.contains('Suite').should('be.visible');
  });
});

describe('Contact Form — Blended UI Submission + Admin API Verification', () => {
  const uniqueSubject = `E2E Verification — ${Date.now()}`;

  const payload: ContactPayload = {
    name: 'Cypress QA Architect',
    email: 'qa.architect@cypress-enterprise.io',
    phone: '01134567890', // Restful-Booker constraint: min 11 chars, max 21
    subject: uniqueSubject,
    description:
      'Submitted by the Cypress E2E framework to validate full-stack data persistence: UI form entry maps correctly to the admin message REST store.',
  };

  beforeEach(() => {
    cy.visit('/');
  });

  it('should submit the contact form via UI and confirm the payload in the admin message store via cy.request', () => {
    contactPage.fillAndSubmit(payload);

    contactPage
      .getSuccessMessage()
      .should('be.visible')
      .and('contain.text', `Thanks for getting in touch ${payload.name}`)
      .and('contain.text', payload.subject);

    cy.loginViaApi(
      Cypress.env('adminUsername') as string,
      Cypress.env('adminPassword') as string,
    );

    cy.getCookie('token')
      .should('exist')
      .then((cookie) => {
        cy.request<MessagesApiResponse>({
          method: 'GET',
          url: '/message/',
          headers: {
            // cy.request does not forward browser cookies automatically.
            Cookie: `token=${cookie!.value}`,
            Accept: 'application/json',
          },
          failOnStatusCode: true,
        }).then(({ status, body }) => {
          expect(status).to.eq(200, 'Admin messages endpoint must return 200');
          expect(body.messages).to.be.an('array').and.not.be.empty;

          // find() over index access makes the assertion order-independent.
          const stored = body.messages.find((m) => m.subject === payload.subject);

          expect(
            stored,
            `Message with subject "${payload.subject}" must be present in the admin message store`,
          ).to.not.be.undefined;

          expect(stored!.name, 'name field must match the submitted value').to.eq(payload.name);
          expect(stored!.email, 'email field must match the submitted value').to.eq(payload.email);
          expect(stored!.phone, 'phone field must match the submitted value').to.eq(payload.phone);
          expect(
            stored!.description,
            'description field must match the submitted value',
          ).to.eq(payload.description);
        });
      });
  });

  it('should display validation errors when the form is submitted with no input', () => {
    contactPage.scrollToForm();
    contactPage.submit();

    contactPage
      .getValidationAlert()
      .should('be.visible')
      .and('contain.text', 'must be greater than or equal to');

    cy.get('.contact').should('not.contain.text', 'Thanks for getting in touch');
  });
});
