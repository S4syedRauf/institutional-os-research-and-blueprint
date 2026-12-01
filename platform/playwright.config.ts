import { defineConfig } from '@playwright/test';

/** S1: the actual compose SPA and Keycloak. No local webServer or mocked network. */
export default defineConfig({
  testDir: '.',
  testMatch: '**/ops/e2e/browser-signin.spec.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: true,
  timeout: 150_000,
  expect: { timeout: 15_000 },
  outputDir: '.reports/browser-output',
  reporter: [['line'], ['json', { outputFile: '.reports/browser.json' }]],
  projects: [{ name: 'chromium', use: { browserName: 'chromium', headless: true, trace: 'off', screenshot: 'only-on-failure' } }],
});
