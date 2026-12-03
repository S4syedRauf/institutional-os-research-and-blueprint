/**
 * guard.test.tsx — the route guard and the auth configuration (T-1.1).
 * ----------------------------------------------------------------------------
 * A fake AuthManager (the narrow interface the console uses) drives the guard through every state:
 * demo, unauthenticated → IdP redirect (with the page the user asked for as return state),
 * authenticated, expired token, and start-up failure. Also pins the fail-closed configuration rules
 * and the "no token in storage" source rules for the auth and data-access code.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { render, screen, waitFor } from '@testing-library/react';
import type { User } from 'oidc-client-ts';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider, type AuthManager } from './AuthContext';
import { RequireAuth } from './RequireAuth';
import { readAuthConfig, type AuthConfig } from './config';

const LIVE: AuthConfig = readAuthConfig({ VITE_API_URL: 'https://api.test', VITE_OIDC_AUTHORITY: 'https://idp.test/realms/ios', VITE_OIDC_CLIENT_ID: 'ios-web' }, 'https://app.test');

const user = (over: Partial<User> = {}) => ({ access_token: 'tok', expired: false, profile: { sub: 'u1', name: 'Asha' }, ...over }) as unknown as User;
const fakeManager = (getUser: () => Promise<User | null>) => {
  const signinRedirect = vi.fn(async () => undefined);
  const noop = () => undefined;
  const accessTokenExpiredListeners = new Set<() => void>();
  const addAccessTokenExpired = vi.fn((cb: () => void) => accessTokenExpiredListeners.add(cb));
  const removeAccessTokenExpired = vi.fn((cb: () => void) => accessTokenExpiredListeners.delete(cb));
  const events = { addUserLoaded: noop, removeUserLoaded: noop, addUserUnloaded: noop, removeUserUnloaded: noop, addSilentRenewError: noop, removeSilentRenewError: noop, addAccessTokenExpired, removeAccessTokenExpired };
  const manager = {
    getUser,
    signinRedirect,
    signinRedirectCallback: vi.fn(),
    signoutRedirect: vi.fn(),
    events,
  } as AuthManager;
  return { manager, signinRedirect, addAccessTokenExpired, removeAccessTokenExpired, emitAccessTokenExpired: () => accessTokenExpiredListeners.forEach((cb) => cb()) };
};
const renderGuarded = (config: AuthConfig, manager: AuthManager | undefined, url = '/students?term=2') => {
  const router = createMemoryRouter([{ path: '/students', element: <RequireAuth><p>Secret page</p></RequireAuth> }], { initialEntries: [url] });
  return render(<AuthProvider config={config} {...(manager ? { manager } : {})}><RouterProvider router={router} /></AuthProvider>);
};

describe('RequireAuth (route guard)', () => {
  it('redirects an unauthenticated visitor to the IdP, remembering the requested page, and never renders it', async () => {
    const { manager, signinRedirect } = fakeManager(async () => null);
    renderGuarded(LIVE, manager);
    await waitFor(() => expect(signinRedirect).toHaveBeenCalledTimes(1));
    expect(signinRedirect).toHaveBeenCalledWith({ state: '/students?term=2' });
    expect(screen.queryByText('Secret page')).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent(/Redirecting to sign-in/);
  });

  it('treats an expired token as signed out', async () => {
    const { manager, signinRedirect } = fakeManager(async () => user({ expired: true }));
    renderGuarded(LIVE, manager);
    await waitFor(() => expect(signinRedirect).toHaveBeenCalled());
    expect(screen.queryByText('Secret page')).toBeNull();
  });

  it('renders the page for a signed-in user and does not redirect', async () => {
    const { manager, signinRedirect } = fakeManager(async () => user());
    renderGuarded(LIVE, manager);
    expect(await screen.findByText('Secret page')).toBeInTheDocument();
    expect(signinRedirect).not.toHaveBeenCalled();
  });

  it('redirects an authenticated route after accessTokenExpired and removes the listener on unmount', async () => {
    const { manager, signinRedirect, addAccessTokenExpired, removeAccessTokenExpired, emitAccessTokenExpired } = fakeManager(async () => user());
    const rendered = renderGuarded(LIVE, manager);
    expect(await screen.findByText('Secret page')).toBeInTheDocument();
    const listener = addAccessTokenExpired.mock.calls[0]?.[0];
    expect(listener).toBeDefined();

    emitAccessTokenExpired();
    await waitFor(() => expect(signinRedirect).toHaveBeenCalledWith({ state: '/students?term=2' }));
    expect(screen.queryByText('Secret page')).toBeNull();

    rendered.unmount();
    expect(removeAccessTokenExpired).toHaveBeenCalledWith(listener);
    const redirectCount = signinRedirect.mock.calls.length;
    emitAccessTokenExpired();
    expect(signinRedirect).toHaveBeenCalledTimes(redirectCount);
  });

  it('shows an error (not the page) when the session cannot be read', async () => {
    const { manager } = fakeManager(async () => { throw new Error('storage broke'); });
    renderGuarded(LIVE, manager);
    expect(await screen.findByText(/Sign-in could not start: storage broke/)).toBeInTheDocument();
    expect(screen.queryByText('Secret page')).toBeNull();
  });

  it('is open only in demo mode (no API configured, fictional data)', async () => {
    renderGuarded({ mode: 'demo' }, undefined);
    expect(await screen.findByText('Secret page')).toBeInTheDocument();
  });
});

describe('readAuthConfig (fails closed)', () => {
  const env = { VITE_API_URL: 'https://api.test', VITE_OIDC_AUTHORITY: 'https://idp.test/realms/ios', VITE_OIDC_CLIENT_ID: 'ios-web' };
  it('is demo only when VITE_API_URL is unset or blank', () => {
    expect(readAuthConfig({}, 'https://app.test')).toEqual({ mode: 'demo' });
    expect(readAuthConfig({ VITE_API_URL: '  ' }, 'https://app.test')).toEqual({ mode: 'demo' });
  });
  it('refuses a live build without an authority or client id', () => {
    expect(() => readAuthConfig({ ...env, VITE_OIDC_AUTHORITY: '' }, 'https://app.test')).toThrow(/VITE_OIDC_AUTHORITY/);
    expect(() => readAuthConfig({ ...env, VITE_OIDC_CLIENT_ID: undefined }, 'https://app.test')).toThrow(/VITE_OIDC_CLIENT_ID/);
  });
  it('requires https for the IdP, except localhost', () => {
    expect(() => readAuthConfig({ ...env, VITE_OIDC_AUTHORITY: 'http://idp.example/realms/x' }, 'https://app.test')).toThrow(/https/);
    expect(() => readAuthConfig({ ...env, VITE_OIDC_AUTHORITY: 'nonsense' }, 'https://app.test')).toThrow(/absolute URL/);
    expect(readAuthConfig({ ...env, VITE_OIDC_AUTHORITY: 'http://localhost:8081/realms/ios' }, 'http://localhost:5173').mode).toBe('live');
    expect(readAuthConfig({ ...env, VITE_OIDC_AUTHORITY: 'http://idp.localhost:8081/realms/ios' }, 'http://localhost:5173').mode).toBe('live');
    expect(() => readAuthConfig({ ...env, VITE_OIDC_AUTHORITY: 'http://evil-localhost.example/realms/ios' }, 'https://app.test')).toThrow(/https/);
  });
});

describe('browser storage rules (source level)', () => {
  const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : /\.(ts|tsx)$/.test(e.name) && !/\.test\./.test(e.name) ? [join(dir, e.name)] : []));
  const src = join(__dirname, '..');
  const code = (f: string) => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

  it('auth and data-access code never touch localStorage and never use the retired ios.token key', () => {
    for (const f of [...walk(join(src, 'auth')), ...walk(join(src, 'data-access'))]) {
      expect(code(f), f).not.toMatch(/localStorage/);
      expect(code(f), f).not.toMatch(/ios\.token|TOKEN_KEY/);
    }
  });
  it('the only storage the auth code names is sessionStorage for the PKCE state; the user store is in memory', () => {
    const m = code(join(src, 'auth', 'manager.ts'));
    expect(m).toMatch(/InMemoryWebStorage/);
    expect(m).toMatch(/userStore: new WebStorageStateStore\(\{ store: new InMemoryWebStorage\(\) \}\)/);
    expect(m).toMatch(/stateStore: new WebStorageStateStore\(\{ store: globalThis\.sessionStorage \}\)/);
    expect(m).not.toMatch(/offline_access/);
  });
  it('the sign-in page has no pseudo sign-in that just navigates to the console', () => {
    const page = code(join(src, 'modules', 'ios-auth', 'pages', 'SignInPage.tsx'));
    expect(page).not.toMatch(/navigate\(\s*['"]\/['"]\s*\)/);
    expect(page).not.toMatch(/useNavigate/);
  });
});
