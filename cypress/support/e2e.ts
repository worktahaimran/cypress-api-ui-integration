import './commands';
import 'cypress-plugin-api';

// Suppress harmless ResizeObserver loop errors emitted by third-party UI libraries
// (Bootstrap, React-DOM) that would otherwise fail specs unrelated to layout measurement.
Cypress.on('uncaught:exception', (err: Error) => {
  if (err.message.includes('ResizeObserver loop limit exceeded')) {
    return false;
  }
  return true;
});
