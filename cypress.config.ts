import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    baseUrl: 'https://automationintesting.online',
    specPattern: 'cypress/e2e/**/*.cy.ts',
    supportFile: 'cypress/support/e2e.ts',
    fixturesFolder: 'cypress/fixtures',
    screenshotsFolder: 'cypress/screenshots',
    videosFolder: 'cypress/videos',

    // Disable video in CI to reduce artifact storage; enable locally when debugging
    video: false,
    screenshotOnRunFailure: true,

    viewportWidth: 1280,
    viewportHeight: 720,

    retries: {
      runMode: 2,
      openMode: 0,
    },

    defaultCommandTimeout: 10000,
    requestTimeout: 15000,
    responseTimeout: 15000,
    pageLoadTimeout: 30000,

    // Secrets injected at runtime via CI environment variables or cypress.env.json
    env: {
      adminUsername: 'admin',
      adminPassword: 'password',
    },

    setupNodeEvents(on, config) {
      return config;
    },
  },
});
