/**
 * Chooses the PlatformApi adapter for the console (owned by institution-os, not vendored).
 * ----------------------------------------------------------------------------
 *   VITE_API_URL unset  → createMockApi() (demo tenant, shown with a banner)
 *   VITE_API_URL set    → createHttpApi() against apps/api
 * A configured URL that is not http(s) throws at start-up: the console must never
 * quietly show demo data where real data was expected.
 *
 * Token: the live adapter asks the injected `getToken` on every request. That function is
 * supplied by src/App.tsx from the OIDC session (src/auth, ADR-0010), which holds the access
 * token in memory only. This module never reads or writes browser storage.
 */
import { createMockApi, type PlatformApi } from './api';
import { createHttpApi } from './http';

export interface SelectOptions {
  env?: { VITE_API_URL?: string };
  /** Returns the current access token, or null when signed out. Required in live mode. */
  getToken?: () => Promise<string | null> | string | null;
  fetch?: typeof fetch;
}

export const createConfiguredApi = (opts: SelectOptions = {}): PlatformApi => {
  const env = opts.env ?? (import.meta.env as { VITE_API_URL?: string });
  const url = env.VITE_API_URL?.trim();
  if (!url) return createMockApi();
  if (!opts.getToken) throw new Error('Live mode needs a getToken() from the OIDC session (src/auth)');
  try {
    return createHttpApi({ baseUrl: url, getToken: opts.getToken, ...(opts.fetch ? { fetch: opts.fetch } : {}) });
  } catch {
    throw new Error('VITE_API_URL must be an absolute http(s) URL, e.g. https://api.example.org');
  }
};
