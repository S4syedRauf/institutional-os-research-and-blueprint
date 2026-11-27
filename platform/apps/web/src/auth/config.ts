/**
 * Auth configuration (T-1.1, ADR-0010).
 * ----------------------------------------------------------------------------
 *   VITE_API_URL unset  → mode "demo": mock data, nothing to protect, no sign-in.
 *   VITE_API_URL set    → mode "live": VITE_OIDC_AUTHORITY and VITE_OIDC_CLIENT_ID are REQUIRED;
 *                         a half-configured live build throws at start-up (fail closed) instead of
 *                         silently skipping the guard.
 * The authority must be https (http only for localhost development).
 */
export interface LiveAuthConfig {
  mode: 'live';
  authority: string;
  clientId: string;
  redirectUri: string;
  postLogoutRedirectUri: string;
  scope: string;
}
export type AuthConfig = { mode: 'demo' } | LiveAuthConfig;
export interface AuthEnv { VITE_API_URL?: string; VITE_OIDC_AUTHORITY?: string; VITE_OIDC_CLIENT_ID?: string }

/** Plain http is tolerated only for a loopback IdP (localhost, 127.0.0.1, *.localhost) in development. */
const isLocalHttp = (u: URL) => u.protocol === 'http:' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1' || u.hostname.endsWith('.localhost'));

export const readAuthConfig = (env: AuthEnv, origin: string): AuthConfig => {
  if (!env.VITE_API_URL?.trim()) return { mode: 'demo' };
  const authority = env.VITE_OIDC_AUTHORITY?.trim();
  const clientId = env.VITE_OIDC_CLIENT_ID?.trim();
  if (!authority || !clientId) {
    throw new Error('Live mode (VITE_API_URL) requires VITE_OIDC_AUTHORITY and VITE_OIDC_CLIENT_ID');
  }
  let url: URL;
  try { url = new URL(authority); } catch { throw new Error('VITE_OIDC_AUTHORITY must be an absolute URL'); }
  if (url.protocol !== 'https:' && !isLocalHttp(url)) throw new Error('VITE_OIDC_AUTHORITY must be https (http only for localhost or *.localhost)');
  return {
    mode: 'live',
    authority: authority.replace(/\/+$/, ''),
    clientId,
    redirectUri: `${origin}/auth/callback`,
    postLogoutRedirectUri: `${origin}/auth/sign-in`,
    scope: 'openid profile',
  };
};
