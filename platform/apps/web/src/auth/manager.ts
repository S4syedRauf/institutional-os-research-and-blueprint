/**
 * The OIDC client (oidc-client-ts, authorisation code + PKCE).
 * ----------------------------------------------------------------------------
 * Storage rules (ADR-0010, owner decision D3):
 *   • the USER (access token, refresh token, id token) lives in memory only (InMemoryWebStorage);
 *   • sessionStorage holds only the single-use PKCE `code_verifier`, `state` and `nonce`
 *     (the library default would be localStorage, so it is set explicitly);
 *   • nothing is ever written to localStorage.
 * A hard reload therefore starts signed out and re-authenticates through the IdP's SSO session.
 * Silent renew uses the refresh token held in memory. We do not request `offline_access`.
 */
import { InMemoryWebStorage, UserManager, WebStorageStateStore, type UserManagerSettings } from 'oidc-client-ts';
import type { LiveAuthConfig } from './config';

export const createUserManager = (cfg: LiveAuthConfig, overrides: Partial<UserManagerSettings> = {}): UserManager =>
  new UserManager({
    authority: cfg.authority,
    client_id: cfg.clientId,
    redirect_uri: cfg.redirectUri,
    post_logout_redirect_uri: cfg.postLogoutRedirectUri,
    response_type: 'code',
    scope: cfg.scope,
    loadUserInfo: false,
    automaticSilentRenew: true,
    monitorSession: false,
    userStore: new WebStorageStateStore({ store: new InMemoryWebStorage() }),
    stateStore: new WebStorageStateStore({ store: globalThis.sessionStorage }),
    ...overrides,
  });
