/**
 * select.test.ts — which adapter the console runs on.
 * A configured API URL must never silently fall back to demo data (a production
 * console showing fictional records would be worse than an error).
 */
import { describe, expect, it, vi } from 'vitest';
import { TOKEN_KEY, createConfiguredApi } from './select';

const storage = (v: string | null) => ({ getItem: vi.fn((k: string) => (k === TOKEN_KEY ? v : null)) });

describe('createConfiguredApi', () => {
  it('uses the demo adapter when no API URL is configured', () => {
    expect(createConfiguredApi({ env: {}, storage: storage(null) }).mode).toBe('demo');
    expect(createConfiguredApi({ env: { VITE_API_URL: '' }, storage: storage(null) }).mode).toBe('demo');
  });
  it('uses the live adapter when an API URL is configured', () => {
    expect(createConfiguredApi({ env: { VITE_API_URL: 'https://api.example' }, storage: storage(null) }).mode).toBe('live');
  });
  it('refuses to start on an invalid URL instead of falling back to demo data', () => {
    for (const VITE_API_URL of ['not a url', 'javascript:alert(1)', 'ftp://x']) {
      expect(() => createConfiguredApi({ env: { VITE_API_URL }, storage: storage(null) })).toThrow(/VITE_API_URL/);
    }
  });
  it('reads the token from storage on every request and sends it only to the configured host', async () => {
    const seen: Array<{ url: string; auth: string | null }> = [];
    const fetchFn = (async (url: RequestInfo | URL, init?: RequestInit) => {
      seen.push({ url: String(url), auth: new Headers(init?.headers).get('authorization') });
      return new Response(JSON.stringify({ items: [] }), { status: 200 });
    }) as typeof fetch;
    const store = { v: 'first' as string | null, getItem: (k: string) => (k === TOKEN_KEY ? store.v : null) };
    const api = createConfiguredApi({ env: { VITE_API_URL: 'https://api.example' }, storage: store, fetch: fetchFn });
    await api.orgUnits();
    store.v = 'second';
    await api.orgUnits();
    store.v = null;
    await expect(api.orgUnits()).rejects.toMatchObject({ status: 401 });
    expect(seen).toEqual([
      { url: 'https://api.example/v1/org-units', auth: 'Bearer first' },
      { url: 'https://api.example/v1/org-units', auth: 'Bearer second' },
    ]);
  });
});
