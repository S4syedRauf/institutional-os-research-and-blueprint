/**
 * Chooses the PlatformApi adapter for the console (owned by institution-os, not vendored).
 * ----------------------------------------------------------------------------
 *   VITE_API_URL unset  → createMockApi() (demo tenant, shown with a banner)
 *   VITE_API_URL set    → createHttpApi() against apps/api
 * A configured URL that is not http(s) throws at start-up: the console must never
 * quietly show demo data where real data was expected.
 *
 * Token: until the browser OIDC sign-in (authorization code + PKCE) ships, the live
 * adapter reads a bearer token from sessionStorage['ios.token'] — for development
 * only; it is the single place to replace when sign-in lands (spec/SPEC-web-http-adapter.md §7).
 */
import { createMockApi, type PlatformApi } from './api';
import { createHttpApi } from './http';

export const TOKEN_KEY = 'ios.token';

export interface SelectOptions {
  env?: { VITE_API_URL?: string };
  storage?: { getItem(key: string): string | null };
  fetch?: typeof fetch;
}

export const createConfiguredApi = (opts: SelectOptions = {}): PlatformApi => {
  const env = opts.env ?? (import.meta.env as { VITE_API_URL?: string });
  const url = env.VITE_API_URL?.trim();
  if (!url) return createMockApi();
  const storage = opts.storage ?? globalThis.sessionStorage;
  try {
    return createHttpApi({ baseUrl: url, getToken: () => storage.getItem(TOKEN_KEY), ...(opts.fetch ? { fetch: opts.fetch } : {}) });
  } catch {
    throw new Error('VITE_API_URL must be an absolute http(s) URL, e.g. https://api.example.org');
  }
};
