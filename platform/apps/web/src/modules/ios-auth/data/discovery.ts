/**
 * Institution discovery — module: ios-auth.
 * ----------------------------------------------------------------------------
 * "Home realm discovery": the user types an email, we find which tenant owns
 * that domain and which OIDC issuer signs its users in. Institution OS never
 * stores passwords (ADR-0004 / spec SPEC-trust-spine §OIDC); the tenant's own
 * identity provider (Keycloak, Google Workspace, Entra ID …) authenticates.
 * Today the directory is the demo tenant; apps/api (task T4) will serve
 * GET /v1/discovery?email=… with the same shape.
 * Customise: DIRECTORY entries.
 */
import { ISSUER, TENANT } from '@/data-access/fixtures';

export interface DiscoveryResult {
  tenantName: string;
  issuer: string;
  /** Human label for the button, e.g. "Sunrise SSO". */
  providerLabel: string;
}

const DIRECTORY: Array<{ domains: string[]; result: DiscoveryResult }> = [
  { domains: ['sunrise.example', 'students.sunrise.example'], result: { tenantName: TENANT.name, issuer: ISSUER, providerLabel: 'Sunrise SSO' } },
];

export const EMAIL_RE = /^[^\s@]+@([^\s@]+\.[^\s@]+)$/;

export type Discovery = { kind: 'invalid' } | { kind: 'unknown'; domain: string } | { kind: 'found'; domain: string; result: DiscoveryResult };

export const discover = (email: string): Discovery => {
  const m = EMAIL_RE.exec(email.trim().toLowerCase());
  if (!m) return { kind: 'invalid' };
  const domain = m[1];
  const hit = DIRECTORY.find((d) => d.domains.includes(domain));
  return hit ? { kind: 'found', domain, result: hit.result } : { kind: 'unknown', domain };
};
