/**
 * Vitest configuration — @ios/web unit and component tests.
 * ----------------------------------------------------------------------------
 * Reuses vite.config.ts (the `@` alias and the React plugin) and runs tests in
 * jsdom. Tests live next to the code as src/**\/*.test.{ts,tsx}. The database
 * suites use the workspace-root config instead (they need PostgreSQL).
 * Customise: add setup in src/test/setup.ts.
 */
import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      include: ['src/**/*.test.{ts,tsx}'],
      setupFiles: ['src/test/setup.ts'],
      css: false,
      testTimeout: 20000,
    },
  }),
);
