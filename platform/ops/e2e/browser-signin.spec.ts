/** S1 — actual Chromium, compose SPA, Keycloak and PostgreSQL-backed API. CI only.
 * No token endpoint or API response is mocked. The expiry control holds renewal
 * pending, waits for the signed token to REALLY expire at the API, then wakes the
 * paused browser clock (equivalent to a suspended tab). Credentials are synthetic.
 */
import { test, expect, request as requests, type APIRequestContext, type BrowserContext, type Page, type Response } from '@playwright/test';
import { BROWSER_PROOFS } from '../../scripts/browser-evidence.js';

const WEB = 'http://localhost:8080';
const IDP = 'http://idp.localhost:8081/realms/ios';
const API = 'http://localhost:3000';
const TOKEN = `${IDP}/protocol/openid-connect/token`;
const AUTH = /http:\/\/idp\.localhost:8081\/realms\/ios\/protocol\/openid-connect\/auth/;

// Match the existing IdentityService tolerance; do not change product policy.
const API_CLOCK_TOLERANCE_MS = 30_000;
const syntheticAdminHeaders = async (admin: APIRequestContext) => {
  const login = await admin.post('http://idp.localhost:8081/realms/master/protocol/openid-connect/token', {
    form: { grant_type: 'password', client_id: 'admin-cli', username: 'admin', password: 'admin-dev-only' },
  });
  expect(login.status(), 'synthetic Keycloak administrator login').toBe(200);
  const token = (await login.json() as { access_token: string }).access_token;
  return { Authorization: `Bearer ${token}` };
};

/** Report booleans, never storage contents or token values, even on failure. */
const assertTokenFreeStorage = async (page: Page, kind: 'localStorage' | 'sessionStorage', secrets: string[]) => {
  const summary = await page.evaluate(({ kind, secrets }) => {
    const store = window[kind];
    const entries = Object.entries(store);
    return {
      noTokenKeys: entries.every(([k]) => !/access_token|refresh_token|id_token|oidc\.user/i.test(k)),
      noTokenValues: entries.every(([, v]) => secrets.every((secret) => !v.includes(secret))),
    };
  }, { kind, secrets });
  expect(summary.noTokenKeys, `${kind}: no token-bearing key`).toBe(true);
  expect(summary.noTokenValues, `${kind}: no token value`).toBe(true);
};

// One real session, seven individually reported assertions; any failure is fatal,
// no retries and no test.fail/skip/fixme. A failed serial step cannot prove later ones.
test.describe.serial('S1 real browser sign-in', () => {
  let admin: APIRequestContext;
  let context: BrowserContext;
  let page: Page;
  let originalClient: Record<string, unknown> | undefined;
  let clientUrl: string | undefined;
  let tokens: Record<string, string> = {};
  let expiresAt = 0;
  let pausedAt = 0;
  let meResponse: Promise<Response>;
  let releaseRenew: () => void = () => undefined;
  const renewalHeld = new Promise<void>((resolve) => { releaseRenew = resolve; });
  const secrets = () => ['access_token', 'refresh_token', 'id_token'].map((k) => tokens[k]).filter((s): s is string => !!s);

  test.beforeAll(async ({ browser }) => {
    if (process.env.GITHUB_ACTIONS !== 'true') throw new Error('S1 real browser acceptance runs only in compose-e2e GitHub CI');
    admin = await requests.newContext();
    const headers = await syntheticAdminHeaders(admin);
    const clients = await admin.get('http://idp.localhost:8081/admin/realms/ios/clients?clientId=ios-web', { headers });
    expect(clients.status()).toBe(200);
    const list = await clients.json() as Array<Record<string, unknown>>;
    expect(list.length).toBe(1);
    originalClient = list[0]!;
    clientUrl = `http://idp.localhost:8081/admin/realms/ios/clients/${String(originalClient.id)}`;
    // Runtime synthetic fixture only; exported realm and product OIDC settings unchanged.
    // 90s leaves 30s before normal automatic renewal; the loaded page is then paused.
    const update = await admin.put(clientUrl, { headers, data: { ...originalClient, attributes: { ...(originalClient.attributes as Record<string, string>), 'access.token.lifespan': '90' } } });
    expect(update.status()).toBe(204);
    // Preserve credentials only in this in-memory context for cleanup.
    await admin.dispose();
    admin = await requests.newContext({ extraHTTPHeaders: headers });
    context = await browser.newContext();
    page = await context.newPage();
    await page.clock.install();
    await page.route(TOKEN, async (route) => {
      if (new URLSearchParams(route.request().postData() ?? '').get('grant_type') === 'refresh_token') {
        await renewalHeld;
        await route.abort().catch(() => undefined); // navigation may already have cancelled it
      } else {
        await route.continue(); // real code + PKCE exchange, never fulfil a synthetic response
      }
    });
  });

  test.afterAll(async () => {
    releaseRenew();
    if (context) await context.close();
    if (admin) {
      try {
        if (clientUrl && originalClient) {
          // The master admin token is short-lived too. Reauthenticate for cleanup,
          // rather than extending any realm lifespan to make a test pass.
          const cleanup = await requests.newContext();
          try {
            const headers = await syntheticAdminHeaders(cleanup);
            const restore = await cleanup.put(clientUrl, { headers, data: originalClient });
            expect(restore.status(), 'restore synthetic client settings').toBe(204);
          } finally { await cleanup.dispose(); }
        }
      } finally { await admin.dispose(); }
    }
  });

  test(BROWSER_PROOFS[0]!, async () => {
    await page.goto(WEB);
    await expect(page).toHaveURL(AUTH);
    const url = new URL(page.url());
    expect(url.hostname).toBe('idp.localhost');
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('code_challenge')).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(url.searchParams.get('redirect_uri')).toBe(`${WEB}/auth/callback`);
    console.log('ASSERT 1: actual SPA redirect -> idp.localhost, code + PKCE S256');
  });

  test(BROWSER_PROOFS[1]!, async () => {
    await expect(page.locator('#kc-form-login')).toBeVisible();
    await expect(page.locator('#username')).toBeVisible();
    await expect(page.locator('#password')).toBeVisible();
    console.log('ASSERT 2: real Keycloak credential form visible');
  });

  test(BROWSER_PROOFS[2]!, async () => {
    const callback = page.waitForRequest((r) => r.isNavigationRequest() && new URL(r.url()).pathname === '/auth/callback');
    const exchange = page.waitForResponse((r) => r.url() === TOKEN && new URLSearchParams(r.request().postData() ?? '').get('grant_type') === 'authorization_code');
    meResponse = page.waitForResponse((r) => r.url() === `${API}/v1/me` && r.request().method() === 'GET');
    await page.locator('#username').fill('dev.admin');
    await page.locator('#password').fill('dev-only-password');
    await page.locator('#kc-login').click();
    const request = await callback;
    const returned = new URL(request.url());
    expect(returned.origin).toBe(WEB);
    expect(!!returned.searchParams.get('code'), 'callback has a real code').toBe(true);
    expect(!!returned.searchParams.get('state'), 'callback has state').toBe(true);
    const response = await exchange;
    expect(response.status()).toBe(200);
    tokens = await response.json() as Record<string, string>;
    expect(!!tokens.access_token, 'real token issued').toBe(true);
    const claims = JSON.parse(Buffer.from(tokens.access_token!.split('.')[1]!, 'base64url').toString()) as { iss: string; sub: string; aud: string | string[]; exp: number };
    expect(claims.iss).toBe(IDP);
    expect(claims.sub).toBe('6f1b7d3e-2a44-4c1e-9a55-0d1e5b7c9a01');
    expect([claims.aud].flat()).toContain('institution-os');
    expiresAt = claims.exp * 1000;
    await expect(page).toHaveURL(`${WEB}/`);
    console.log('ASSERT 3: credentials -> actual callback -> real Keycloak token exchange');
  });

  test(BROWSER_PROOFS[3]!, async () => {
    const response = await meResponse;
    expect(response.status(), 'real authenticated GET /v1/me').toBe(200);
    const me = await response.json() as { tenant: { id: string; name: string }; account: { id: string }; displayName: string };
    expect(me.tenant.id).toBe('00000000-0000-4000-8000-0000000000d1');
    expect(me.account.id).toBe('00000000-0000-4000-8000-0000000000d3');
    expect(me.displayName).toBe('Dev Admin');
    await expect(page.getByText(`${me.tenant.name} at a glance`)).toBeVisible();
    await expect(page.getByText(`Welcome back, ${me.displayName.split(' ')[0]}`)).toBeVisible();
    await expect(page).toHaveTitle(/Overview/);
    // Pause only after the real page has loaded. Renewal cannot race the expiry
    // proof while this tab is suspended; the API/server clock stays completely real.
    await page.clock.pauseAt(Date.now() + 1000);
    pausedAt = await page.evaluate(() => Date.now());
    console.log('ASSERT 4: Overview renders fixture identity from real GET /v1/me');
  });

  test(BROWSER_PROOFS[4]!, async () => {
    await assertTokenFreeStorage(page, 'localStorage', secrets());
    // Fault injection: the SAME assertion must reject a real issued token placed
    // in storage, then still pass after cleanup. No weakening to allow a token.
    try {
      await page.evaluate((token) => window.localStorage.setItem('s1-negative-token', token), tokens.access_token!);
      await expect(assertTokenFreeStorage(page, 'localStorage', secrets())).rejects.toThrow();
      console.log('NEGATIVE CONTROL: localStorage token contamination was rejected');
    } finally {
      await page.evaluate(() => window.localStorage.removeItem('s1-negative-token'));
    }
    await assertTokenFreeStorage(page, 'localStorage', secrets());
    console.log('ASSERT 5: localStorage contains no access/refresh/id token');
  });

  test(BROWSER_PROOFS[5]!, async () => {
    expect(secrets().length, 'issued token set, not an empty vacuous check').toBeGreaterThanOrEqual(2);
    await assertTokenFreeStorage(page, 'sessionStorage', secrets());
    console.log('ASSERT 6: sessionStorage contains no access/refresh/id token');
  });

  test(BROWSER_PROOFS[6]!, async () => {
    expect(expiresAt, 'genuine exp claim exists').toBeGreaterThan(0);
    const rejectedAt = expiresAt + API_CLOCK_TOLERANCE_MS + 1500;
    const remaining = rejectedAt - Date.now();
    expect(remaining, 'bounded synthetic lifetime plus existing API tolerance').toBeLessThan(125_000);
    // Node and API time are not mocked: wait past the real verifier's 30s tolerance.
    while (Date.now() < rejectedAt) {
      const wait = Math.min(15_000, rejectedAt - Date.now());
      console.log(`Expiry proof: awaiting genuine API expiry (${Math.ceil(wait / 1000)}s interval)`);
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
    const expired = await admin.get(`${API}/v1/me`, { headers: { Authorization: `Bearer ${tokens.access_token!}` } });
    expect(expired.status(), 'API rejects the SAME genuinely expired signed token').toBe(401);
    console.log('NEGATIVE CONTROL: genuine expired signed token -> API 401');
    await context.clearCookies(); // require a visible real Keycloak form, not instant SSO
    await page.clock.fastForward(Math.max(1, expiresAt + 2000 - pausedAt));
    await expect(page).toHaveURL(AUTH, { timeout: 8000 });
    await expect(page.locator('#kc-form-login')).toBeVisible({ timeout: 8000 });
    console.log('ASSERT 7: expired token -> real IdP reauthentication form, not a blank/guarded page');
  });
});
