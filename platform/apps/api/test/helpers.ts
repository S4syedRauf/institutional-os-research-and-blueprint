import { createLocalJWKSet, exportJWK, exportPKCS8, generateKeyPair, importPKCS8, SignJWT, type JWK, type JWTPayload, type JWTVerifyGetKey } from 'jose';
import { JwksProvider } from '../src/identity/jwks.js';

/** A signing identity provider for tests: one key pair, publishes its public JWK. */
export interface TestIdp {
  issuer: string;
  audience: string;
  kid: string;
  publicJwk: JWK;
  privateKey: CryptoKey;
  /** Sign a token. Defaults are valid; override any claim or header to attack. */
  sign(claims?: JWTPayload, opts?: SignOptions): Promise<string>;
}

export interface SignOptions {
  alg?: string;
  kid?: string;
  /** Omit these standard claims entirely. */
  omit?: Array<'iss' | 'aud' | 'sub' | 'exp' | 'iat'>;
  expiresIn?: string | number;
  notBefore?: string | number;
  /** Sign with a different private key (attacker) but keep our kid/issuer. */
  key?: CryptoKey;
}

export interface IdpOptions {
  /** Key type. 'RS256' makes an RSA key whose published JWK carries NO "alg" (as many real IdPs do). */
  keyAlg?: 'ES256' | 'RS256';
}

export async function makeIdp(issuer: string, audience = 'institution-os', kid = `kid-${Math.random().toString(36).slice(2)}`, o: IdpOptions = {}): Promise<TestIdp> {
  const keyAlg = o.keyAlg ?? 'ES256';
  const { publicKey, privateKey } = await generateKeyPair(keyAlg, { extractable: true });
  const publicJwk = { ...(await exportJWK(publicKey)), kid, use: 'sig', ...(keyAlg === 'ES256' ? { alg: 'ES256' } : {}) };
  return {
    issuer, audience, kid, publicJwk, privateKey,
    async sign(claims = {}, opts = {}) {
      const jwt = new SignJWT({ ...claims });
      jwt.setProtectedHeader({ alg: opts.alg ?? keyAlg, kid: opts.kid ?? kid });
      const omit = new Set(opts.omit ?? []);
      if (!omit.has('iss')) jwt.setIssuer(claims.iss ?? issuer);
      if (!omit.has('aud')) jwt.setAudience(claims.aud ?? audience);
      if (!omit.has('iat')) jwt.setIssuedAt();
      if (!omit.has('exp')) jwt.setExpirationTime(opts.expiresIn ?? '5m');
      if (opts.notBefore !== undefined) jwt.setNotBefore(opts.notBefore);
      let key = opts.key ?? privateKey;
      // WebCrypto binds an RSA key to one hash; re-import the SAME key material for another RS*/PS* alg.
      if (!opts.key && opts.alg && opts.alg !== keyAlg && keyAlg === 'RS256') {
        key = await importPKCS8(await exportPKCS8(privateKey), opts.alg);
      }
      return jwt.sign(key);
    },
  };
}

/** Test JWKS provider: serves local key sets per issuer, never touches the network. */
export class StaticJwksProvider extends JwksProvider {
  private readonly sets = new Map<string, JWTVerifyGetKey>();
  constructor(idps: TestIdp[]) {
    super();
    for (const i of idps) this.sets.set(i.issuer, createLocalJWKSet({ keys: [i.publicJwk] }));
  }
  override async keysFor(issuer: string): Promise<JWTVerifyGetKey> {
    const set = this.sets.get(issuer);
    if (!set) throw new Error('no keys for issuer');
    return set;
  }
}

const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');

/** An unsigned token claiming alg "none". */
export function unsignedToken(claims: JWTPayload, kid: string): string {
  return `${b64({ alg: 'none', typ: 'JWT', kid })}.${b64(claims)}.`;
}
