/**
 * Test setup — jsdom gaps that MUI and the Spike shell rely on.
 * ----------------------------------------------------------------------------
 *   • jest-dom matchers (toBeInTheDocument …) registered on this package's
 *     Vitest `expect` (the /vitest entry would bind to the root's Vitest 3).
 *   • window.matchMedia (MUI useMediaQuery in the Spike layout/theme).
 *   • crypto.subtle comes from Node 22's global WebCrypto (used by the audit
 *     hash chain); fail loudly if a runtime ever lacks it.
 * Customise: add polyfills here, never inside tests.
 */
import * as matchers from '@testing-library/jest-dom/matchers';
import { afterEach, expect } from 'vitest';
import { cleanup } from '@testing-library/react';

// Register on *this* package's Vitest (the workspace root pins another major).
expect.extend(matchers);
afterEach(() => cleanup());

if (!window.matchMedia) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });
}

if (!globalThis.crypto?.subtle) throw new Error('WebCrypto (crypto.subtle) is required for audit-chain tests');
