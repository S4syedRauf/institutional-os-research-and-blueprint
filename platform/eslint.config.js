// Root ESLint flat config — covers everything that is NOT the web app:
// apps/api, packages/db, db/test, scripts. (apps/web keeps its own config:
// React hooks rules and the vendored Spike core exceptions live there.)
// Inline `eslint-disable` comments are not used in institution-os code; any
// exception is a justified entry in a config file so it is reviewable in one place.
import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['**/node_modules/**', '**/dist/**', 'apps/web/**', '.reports/**', 'coverage/**'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['apps/api/**/*.ts', 'packages/**/*.ts', 'db/**/*.ts', 'scripts/**/*.ts', 'ops/e2e/**/*.ts', 'playwright.config.ts'],
    languageOptions: { ecmaVersion: 2023, globals: globals.node },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
  },
);
