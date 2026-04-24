// Global support file — Cypress loads this before every spec automatically.
import './commands';
import 'cypress-plugin-api';

// Suppress known ResizeObserver loop errors emitted by third-party UI libraries
// (Bootstrap, React-DOM) that are harmless and unrelated to test outcomes.
// Without this guard, noisy browser errors would fail specs that have nothing
// to do with layout measurement.
Cypress.on('uncaught:exception', (err: Error) => {
  if (err.message.includes('ResizeObserver loop limit exceeded')) {
    return false;
  }
  // Rethrow everything else so genuine application errors still fail the test.
  return true;
});
