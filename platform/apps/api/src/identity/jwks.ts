import { createRemoteJWKSet, type JWTVerifyGetKey } from 'jose';
import { z } from 'zod';

/** Where an issuer's signing keys come from. Swapped for a local set in tests. */
export abstract class JwksProvider {
  abstract keysFor(issuer: string): Promise<JWTVerifyGetKey>;
}

const Discovery = z.object({ issuer: z.string(), jwks_uri: z.url() });

interface Entry { keys: JWTVerifyGetKey; expiresAt: number }

export interface RemoteJwksOptions {
  /** Permit http:// issuers (local development only). */
  allowInsecureHttp: boolean;
  timeoutMs?: number;
  /** How long a discovery document is trusted before it is fetched again. */
  discoveryTtlMs?: number;
}

/**
 * Standard OIDC discovery: GET {issuer}/.well-known/openid-configuration, require the
 * document to repeat the issuer exactly, then read signing keys from its jwks_uri with
 * jose's cached remote key set.
 * Source: https://openid.net/specs/openid-connect-discovery-1_0.html#ProviderConfigurationValidation
 *         https://github.com/panva/jose/blob/main/docs/jwks/remote/functions/createRemoteJWKSet.md
 * The issuer string comes from tenant_idp (registered by an operator), never from a token alone:
 * the caller only asks for issuers that app.idp_audience() already recognised.
 */
export class RemoteJwksProvider extends JwksProvider {
  private readonly cache = new Map<string, Entry>();
  private readonly timeoutMs: number;
  private readonly ttlMs: number;

  constructor(private readonly opts: RemoteJwksOptions) {
    super();
    this.timeoutMs = opts.timeoutMs ?? 5000;
    this.ttlMs = opts.discoveryTtlMs ?? 60 * 60 * 1000;
  }

  override async keysFor(issuer: string): Promise<JWTVerifyGetKey> {
    const hit = this.cache.get(issuer);
    if (hit && hit.expiresAt > Date.now()) return hit.keys;

    this.assertScheme(issuer);
    const url = `${issuer.replace(/\/+$/, '')}/.well-known/openid-configuration`;
    const res = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(this.timeoutMs), headers: { accept: 'application/json' } });
    if (!res.ok) throw new Error(`discovery failed with status ${res.status}`);
    const doc = Discovery.parse(await res.json());
    if (doc.issuer !== issuer) throw new Error('discovery issuer mismatch');
    this.assertScheme(doc.jwks_uri);

    const keys = createRemoteJWKSet(new URL(doc.jwks_uri), { timeoutDuration: this.timeoutMs, cooldownDuration: 30_000 });
    this.cache.set(issuer, { keys, expiresAt: Date.now() + this.ttlMs });
    return keys;
  }

  private assertScheme(raw: string): void {
    const u = new URL(raw);
    if (u.protocol === 'https:') return;
    if (u.protocol === 'http:' && this.opts.allowInsecureHttp) return;
    throw new Error('issuer must use https');
  }
}
