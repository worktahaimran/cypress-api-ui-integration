// =============================================================================
// contact-and-booking.cy.ts
//
// Demonstrates two distinct testing strategies that complement each other:
//
//   Suite 1 — API Boundary Stubbing (cy.intercept)
//     Replaces the live /room/ response with a controlled fixture before the
//     page loads.  This proves the UI rendering pipeline is independent of
//     backend data drift, database state, and network availability.
//
//   Suite 2 — Blended E2E (UI interaction → cy.request read-back)
//     Drives the contact form through real browser events, then uses the admin
//     REST API to confirm the submitted payload was persisted exactly.  This is
//     the "trust but verify" pattern — the UI test confirms the happy path UX;
//     the API assertion confirms the backend received and stored the data.
// =============================================================================

import { ContactPage } from '../pages/ContactPage';
import type {
  ContactPayload,
  MessagesApiResponse,
  RoomsApiResponse,
} from '../support/types';

const contactPage = new ContactPage();

// ─────────────────────────────────────────────────────────────────────────────
// Suite 1 — Room Display via API Boundary Stubbing
// ─────────────────────────────────────────────────────────────────────────────
describe('Room Display — API Boundary Stubbing', () => {
  // Set up the intercept BEFORE cy.visit so Cypress registers the route handler
  // before the app fires its first XHR.  Registering after visit creates a race
  // condition where the live call may resolve before the stub is active.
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

      // The fixture contains exactly 3 rooms — confirms our stub was served
      expect(body.rooms).to.have.length(3);

      // roomids starting at 901 are unique to the fixture and cannot exist in
      // the live database, so their presence proves the stub was consumed
      expect(body.rooms[0].roomid).to.eq(901);
      expect(body.rooms[1].roomid).to.eq(902);
      expect(body.rooms[2].roomid).to.eq(903);
    });
  });

  it('should render all 3 stubbed room cards in the UI', () => {
    cy.wait('@getRooms');

    // Room names STUB-ALPHA, STUB-BETA, STUB-GAMMA are unique to the fixture.
    // If the live API were called instead, these strings would not appear in
    // the DOM — making this assertion a reliable sentinel for the stub.
    cy.contains('STUB-ALPHA').should('be.visible');
    cy.contains('STUB-BETA').should('be.visible');
    cy.contains('STUB-GAMMA').should('be.visible');
  });

  it('should display the correct room types from the fixture', () => {
    cy.wait('@getRooms');

    // The Restful-Booker frontend renders the "type" field in each room card.
    // Asserting on type validates that the mapping from API response → rendered
    // DOM is working correctly with our stubbed payload.
    cy.contains('Single').should('be.visible');
    cy.contains('Double').should('be.visible');
    cy.contains('Suite').should('be.visible');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Suite 2 — Contact Form: Blended UI + Admin API Assertion
// ─────────────────────────────────────────────────────────────────────────────
describe('Contact Form — Blended UI Submission + Admin API Verification', () => {
  // Each test in this suite submits a unique subject using a timestamp so that
  // the API read-back can unambiguously locate the specific submission even if
  // prior test runs left messages in the admin store.
  const uniqueSubject = `E2E Verification — ${Date.now()}`;

  const payload: ContactPayload = {
    name: 'Cypress QA Architect',
    email: 'qa.architect@cypress-enterprise.io',
    // Restful-Booker validates phone: min 11 chars, max 21 chars
    phone: '01134567890',
    subject: uniqueSubject,
    // Description must be at least 20 characters
    description:
      'Submitted by the Cypress E2E framework to validate full-stack data persistence: UI form entry maps correctly to the admin message REST store.',
  };

  beforeEach(() => {
    cy.visit('/');
  });

  it('should submit the contact form via UI and confirm the payload in the admin message store via cy.request', () => {
    // ── Phase 1: UI Interaction ─────────────────────────────────────────────
    // ContactPage.fillAndSubmit() encapsulates all field interactions.  The
    // spec remains readable; locator details are maintained in one place.
    contactPage.fillAndSubmit(payload);

    // ── Phase 2: DOM-level Success Assertion ────────────────────────────────
    // The platform renders a confirmation banner after a successful POST.
    // Asserting on dynamic content (name + subject from our payload) proves
    // the form round-tripped correctly — it is not a static string check.
    contactPage
      .getSuccessMessage()
      .should('be.visible')
      .and('contain.text', `Thanks for getting in touch ${payload.name}`)
      .and('contain.text', payload.subject);

    // ── Phase 3: Admin API Read-Back ────────────────────────────────────────
    // Authenticate as admin via the API (NOT by clicking through the admin UI)
    // and then read the message store to confirm our submission persisted.
    //
    // This "blended" strategy catches a class of bug that pure UI tests miss:
    // the form might display a success banner while silently dropping the
    // payload (failed DB write, misconfigured backend, swallowed exception).
    // The API assertion ensures the data actually reached the backend store.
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
            // cy.request does not automatically forward browser cookies, so we
            // pass the token explicitly.  This mirrors what the admin panel SPA
            // does on every authenticated API call.
            Cookie: `token=${cookie!.value}`,
            Accept: 'application/json',
          },
          failOnStatusCode: true,
        }).then(({ status, body }) => {
          expect(status).to.eq(200, 'Admin messages endpoint must return 200');
          expect(body.messages).to.be.an('array').and.not.be.empty;

          // Locate our specific submission by the unique timestamp-stamped subject.
          // Using find() instead of [0] makes the test order-independent.
          const stored = body.messages.find(
            (m) => m.subject === payload.subject,
          );

          expect(
            stored,
            `Message with subject "${payload.subject}" must be present in the admin message store`,
          ).to.not.be.undefined;

          // Field-by-field equality assertions confirm zero data loss during
          // the form → API → database round trip.
          expect(stored!.name, 'name field must match the submitted value').to.eq(
            payload.name,
          );
          expect(stored!.email, 'email field must match the submitted value').to.eq(
            payload.email,
          );
          expect(stored!.phone, 'phone field must match the submitted value').to.eq(
            payload.phone,
          );
          expect(
            stored!.description,
            'description field must match the submitted value',
          ).to.eq(payload.description);
        });
      });
  });

  it('should display validation errors when the form is submitted with no input', () => {
    contactPage.scrollToForm();

    // Click submit without filling any fields.  The platform should display
    // inline validation feedback — NOT navigate away or show a success banner.
    contactPage.submit();

    contactPage
      .getValidationAlert()
      .should('be.visible')
      .and('contain.text', 'must be greater than or equal to');

    // Ensure the success banner did NOT appear (negative assertion proves the
    // form was correctly blocked by validation).
    cy.get('.contact').should('not.contain.text', 'Thanks for getting in touch');
  });
});
