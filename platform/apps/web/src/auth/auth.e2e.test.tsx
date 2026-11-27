/**
 * auth.e2e.test.tsx — T-1.1 acceptance: a browser session reaches a guarded page with a real token.
 * ----------------------------------------------------------------------------
 * The REAL oidc-client-ts UserManager, the REAL route guard, callback page and HTTP adapter run here.
 * Only the network edge is faked: the IdP's authorisation endpoint (the browser redirect is captured)
 * and its token endpoint (a stubbed fetch, as the owner's brief allows: "IdP mocked in CI").
 *
 *   1. unauthenticated visit to a guarded URL → browser is sent to the IdP (code flow, PKCE S256)
 *   2. IdP "returns" ?code&state → the callback exchanges the code with the stored code_verifier
 *   3. the guarded page renders and its API call carries `Authorization: Bearer <access token>`
 *   4. neither the access, refresh nor id token is in localStorage or sessionStorage
 *
 * Evidence, not formal proof: the live Keycloak round trip is exercised by the compose job (T-1.2).
 */
import { useEffect, useState } from 'react';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createConfiguredApi } from '@/data-access/select';
import { AuthProvider, accessTokenFrom } from './AuthContext';
import AuthCallbackPage from './AuthCallbackPage';
import { RequireAuth } from './RequireAuth';
import { readAuthConfig } from './config';
import { createUserManager } from './manager';

const AUTHORITY = 'https://idp.test/realms/ios';
const API = 'https://api.test';
const ACCESS = 'access-token-AAA111';
const REFRESH = 'refresh-token-BBB222';

const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
const idToken = (nonce: string | null) =>
  [
    b64({ alg: 'RS256', typ: 'JWT' }),
    b64({ iss: AUTHORITY, sub: 'user-1', aud: 'ios-web', name: 'Asha Verma', iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 300, ...(nonce ? { nonce } : {}) }),
    'sig',
  ].join('.');

const METADATA = {
  issuer: AUTHORITY,
  authorization_endpoint: `${AUTHORITY}/protocol/openid-connect/auth`,
  token_endpoint: `${AUTHORITY}/protocol/openid-connect/token`,
  end_session_endpoint: `${AUTHORITY}/protocol/openid-connect/logout`,
  jwks_uri: `${AUTHORITY}/protocol/openid-connect/certs`,
};

const GuardedOrgs = ({ api }: { api: ReturnType<typeof createConfiguredApi> }) => {
  const [text, setText] = useState('loading');
  useEffect(() => {
    api.orgUnits().then((r) => setText(`org units: ${r.length}`), (e: Error) => setText(`failed: ${e.message}`));
  }, [api]);
  return <p>Guarded page — {text}</p>;
};

describe('browser sign-in end to end (mocked IdP)', () => {
  const redirects: string[] = [];
  const apiCalls: Array<{ url: string; auth: string | null }> = [];
  let tokenRequest: URLSearchParams | null = null;

  beforeEach(() => {
    redirects.length = 0;
    apiCalls.length = 0;
    tokenRequest = null;
    sessionStorage.clear();
    localStorage.clear();
    window.history.pushState({}, '', '/');
    const fakeSelf = { location: { assign: (u: string) => redirects.push(u), replace: (u: string) => redirects.push(u) }, stop: () => undefined };
    vi.stubGlobal('self', fakeSelf);
    let nonce: string | null = null;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url === METADATA.token_endpoint) {
          tokenRequest = new URLSearchParams(String(init?.body));
          const last = redirects.at(-1);
          nonce = last ? new URL(last).searchParams.get('nonce') : null;
          return new Response(JSON.stringify({ access_token: ACCESS, refresh_token: REFRESH, token_type: 'Bearer', expires_in: 300, id_token: idToken(nonce), scope: 'openid profile' }), { status: 200, headers: { 'content-type': 'application/json' } });
        }
        if (url.startsWith(API)) {
          apiCalls.push({ url, auth: new Headers(init?.headers).get('authorization') });
          return new Response(JSON.stringify({ items: [{ id: 'o1', name: 'Campus A' }] }), { status: 200, headers: { 'content-type': 'application/json' } });
        }
        throw new Error(`unexpected fetch ${url}`);
      }),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it('unauthenticated → IdP redirect → token → guarded page renders with a Bearer token, and no token touches browser storage', async () => {
    const config = readAuthConfig({ VITE_API_URL: API, VITE_OIDC_AUTHORITY: AUTHORITY, VITE_OIDC_CLIENT_ID: 'ios-web' }, window.location.origin);
    if (config.mode !== 'live') throw new Error('expected live config');
    const manager = createUserManager(config, { metadata: METADATA, automaticSilentRenew: false });
    const api = createConfiguredApi({ env: { VITE_API_URL: API }, getToken: () => accessTokenFrom(manager) });
    const router = createMemoryRouter(
      [
        { path: '/auth/callback', element: <AuthCallbackPage /> },
        { path: '/orgs', element: <RequireAuth><GuardedOrgs api={api} /></RequireAuth> },
      ],
      { initialEntries: ['/orgs'] },
    );
    render(
      <AuthProvider config={config} manager={manager}>
        <RouterProvider router={router} />
      </AuthProvider>,
    );

    // 1. The guard sends the browser to the IdP (authorisation code + PKCE S256); the page is NOT shown.
    await waitFor(() => expect(redirects).toHaveLength(1));
    expect(screen.queryByText(/Guarded page/)).toBeNull();
    const authUrl = new URL(redirects[0]!);
    expect(`${authUrl.origin}${authUrl.pathname}`).toBe(METADATA.authorization_endpoint);
    expect(authUrl.searchParams.get('response_type')).toBe('code');
    expect(authUrl.searchParams.get('client_id')).toBe('ios-web');
    expect(authUrl.searchParams.get('code_challenge_method')).toBe('S256');
    expect(authUrl.searchParams.get('code_challenge')).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(authUrl.searchParams.get('redirect_uri')).toBe(`${window.location.origin}/auth/callback`);
    expect(authUrl.searchParams.get('scope')).not.toMatch(/offline_access/);
    const state = authUrl.searchParams.get('state')!;

    // Only the single-use PKCE state is in sessionStorage (allowed by D3); nothing in localStorage.
    expect(Object.keys(sessionStorage)).toEqual([`oidc.${state}`]);
    expect(localStorage.length).toBe(0);
    const verifier = (JSON.parse(sessionStorage.getItem(`oidc.${state}`)!) as { code_verifier: string }).code_verifier;

    // 2. The IdP redirects back with ?code&state → the callback page exchanges the code.
    window.history.pushState({}, '', `/auth/callback?code=the-code&state=${state}`);
    await router.navigate(`/auth/callback?code=the-code&state=${state}`);

    // 3. Back on the page the user originally asked for, now rendered, calling the API with the bearer token.
    expect(await screen.findByText(/Guarded page — org units: 1/)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/orgs');
    expect(tokenRequest?.get('grant_type')).toBe('authorization_code');
    expect(tokenRequest?.get('code')).toBe('the-code');
    expect(tokenRequest?.get('code_verifier')).toBe(verifier);
    expect(apiCalls).toEqual([{ url: `${API}/v1/org-units`, auth: `Bearer ${ACCESS}` }]);

    // 4. No token in any browser storage (the user lives in memory; the PKCE state was consumed).
    const dump = JSON.stringify({ ...localStorage, ...sessionStorage });
    for (const secret of [ACCESS, REFRESH, 'id_token', 'access_token', 'refresh_token']) expect(dump).not.toContain(secret);
    expect(localStorage.length).toBe(0);
    expect(Object.keys(sessionStorage).filter((k) => k.startsWith('oidc.user'))).toEqual([]);
    expect(await manager.getUser()).not.toBeNull();
    manager.stopSilentRenew();
  });
});
