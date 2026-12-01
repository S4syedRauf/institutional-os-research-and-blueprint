/**
 * AuthProvider / useAuth — the console's only view of "who is signed in".
 * ----------------------------------------------------------------------------
 *   demo      no API configured; nothing to protect (status "demo", treated as open)
 *   loading   deciding whether a user is held in memory
 *   unauthenticated → RequireAuth sends the browser to the IdP
 *   authenticated   → access token available through getAccessToken()
 * The token is read from the in-memory user store on every API call; it is never copied elsewhere.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { SigninRedirectArgs, User } from 'oidc-client-ts';
import type { AuthConfig } from './config';

/** The subset of oidc-client-ts' UserManager the console uses (so tests can inject a fake). */
export interface AuthManager {
  getUser(): Promise<User | null>;
  signinRedirect(args?: SigninRedirectArgs): Promise<void>;
  signinRedirectCallback(url?: string): Promise<User>;
  signoutRedirect(): Promise<void>;
  events: {
    addUserLoaded(cb: (u: User) => void): void;
    removeUserLoaded(cb: (u: User) => void): void;
    addUserUnloaded(cb: () => void): void;
    removeUserUnloaded(cb: () => void): void;
    addSilentRenewError(cb: (e: Error) => void): void;
    removeSilentRenewError(cb: (e: Error) => void): void;
    addAccessTokenExpired(cb: () => void): void;
    removeAccessTokenExpired(cb: () => void): void;
  };
}

export type AuthStatus = 'demo' | 'loading' | 'unauthenticated' | 'authenticated' | 'error';
export interface AuthValue {
  status: AuthStatus;
  error: Error | null;
  /** Display name from the id token claims, when signed in. */
  name: string | null;
  signIn: (returnTo?: string, loginHint?: string) => Promise<void>;
  signOut: () => Promise<void>;
  getAccessToken: () => Promise<string | null>;
  completeSignIn: (url?: string) => Promise<string>;
}

const AuthContext = createContext<AuthValue | null>(null);

const usable = (u: User | null): u is User => !!u && !u.expired && !!u.access_token;

/** The current access token from the manager's in-memory user, or null. Used by App.tsx for the API adapter. */
export const accessTokenFrom = async (m: Pick<AuthManager, 'getUser'>): Promise<string | null> => {
  const u = await m.getUser();
  return usable(u) ? u.access_token : null;
};

export const AuthProvider = ({ config, manager, children }: { config: AuthConfig; manager?: AuthManager; children: ReactNode }) => {
  const live = config.mode === 'live';
  const [status, setStatus] = useState<AuthStatus>(live ? 'loading' : 'demo');
  const [error, setError] = useState<Error | null>(null);
  const [name, setName] = useState<string | null>(null);

  const apply = useCallback((u: User | null) => {
    setStatus(usable(u) ? 'authenticated' : 'unauthenticated');
    setName(usable(u) ? ((u.profile.name as string | undefined) ?? u.profile.sub) : null);
  }, []);

  useEffect(() => {
    if (!live || !manager) return;
    let alive = true;
    const loaded = (u: User) => alive && apply(u);
    const unloaded = () => alive && apply(null);
    const renewFailed = (e: Error) => { if (alive) { setError(e); apply(null); } };
    const tokenExpired = () => alive && apply(null);
    manager.events.addUserLoaded(loaded);
    manager.events.addUserUnloaded(unloaded);
    manager.events.addSilentRenewError(renewFailed);
    manager.events.addAccessTokenExpired(tokenExpired);
    manager.getUser().then((u) => alive && apply(u), (e: unknown) => {
      if (!alive) return;
      setError(e instanceof Error ? e : new Error(String(e)));
      setStatus('error');
    });
    return () => {
      alive = false;
      manager.events.removeUserLoaded(loaded);
      manager.events.removeUserUnloaded(unloaded);
      manager.events.removeSilentRenewError(renewFailed);
      manager.events.removeAccessTokenExpired(tokenExpired);
    };
  }, [live, manager, apply]);

  const value = useMemo<AuthValue>(() => ({
    status,
    error,
    name,
    signIn: async (returnTo = '/', loginHint) => {
      if (!manager) throw new Error('Sign-in is not available in demo mode');
      await manager.signinRedirect({ state: returnTo, ...(loginHint ? { extraQueryParams: { login_hint: loginHint } } : {}) });
    },
    signOut: async () => {
      if (!manager) return;
      await manager.signoutRedirect();
    },
    getAccessToken: async () => (manager ? accessTokenFrom(manager) : null),
    completeSignIn: async (url) => {
      if (!manager) throw new Error('Sign-in is not available in demo mode');
      const u = await manager.signinRedirectCallback(url);
      apply(u);
      return typeof u.state === 'string' && u.state.startsWith('/') && !u.state.startsWith('//') ? u.state : '/';
    },
  }), [status, error, name, manager, apply]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthValue => {
  const v = useContext(AuthContext);
  if (!v) throw new Error('useAuth() needs <AuthProvider> (see src/App.tsx)');
  return v;
};
