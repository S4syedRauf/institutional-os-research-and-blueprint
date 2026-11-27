// ESLint flat config — keeps hooks usage correct and flags unused code.
import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'node_modules'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: { ecmaVersion: 2022, globals: globals.browser },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': 'off',
    },
  },
  {
    // institution-os: upstream Spike debt (see SPIKE-PROVENANCE.md "Upstream debt").
    files: ['src/layouts/full/horizontal/HorizontalNav.tsx', 'src/layouts/full/vertical/sidebar/NavItems.tsx'],
    rules: { 'react-hooks/refs': 'warn', 'react-hooks/set-state-in-effect': 'warn' },
  },
  {
    // Justified exception (replaces an inline eslint-disable): TanStack's ColumnDef<T, V> has one
    // value type V per column, so a table that accepts mixed columns can only be typed with `any`;
    // `never`/`unknown` were tried and reject every real caller (typecheck evidence, T-0.3).
    files: ['src/components/ios/DataTable.tsx'],
    rules: { '@typescript-eslint/no-explicit-any': 'off' },
  },
);
