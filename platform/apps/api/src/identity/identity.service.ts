import { Inject, Injectable } from '@nestjs/common';
import { decodeJwt, jwtVerify } from 'jose';
import { PreAuthDb } from '../db/database.module.js';
import { JwksProvider } from './jwks.js';
import type { RequestContext } from './request-context.js';

/** Asymmetric algorithms only. "none" and every HS* algorithm are never accepted. */
const ALGORITHMS = ['RS256', 'PS256', 'ES256', 'EdDSA'];
const MAX_TOKEN_LENGTH = 8192;
const MAX_ISSUER_LENGTH = 2048;
const MAX_SUBJECT_LENGTH = 512;
const CLOCK_TOLERANCE_SECONDS = 30;
const BEARER = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*)$/;

/**
 * Why authentication failed. Logged server-side (never the token, subject or issuer);
 * the client always receives the same generic 401.
 */
export class AuthenticationFailure extends Error {
  constructor(readonly reason: string) {
    super(reason);
  }
}

@Injectable()
export class IdentityService {
  constructor(
    @Inject(PreAuthDb) private readonly db: PreAuthDb,
    @Inject(JwksProvider) private readonly jwks: JwksProvider,
  ) {}

  /** Authorization header -> the one RequestContext the database allows, or AuthenticationFailure. */
  async authenticate(authorization: string | undefined): Promise<RequestContext> {
    if (!authorization) throw new AuthenticationFailure('missing_header');
    if (authorization.length > MAX_TOKEN_LENGTH + 7) throw new AuthenticationFailure('token_too_long');
    const token = BEARER.exec(authorization)?.[1];
    if (!token) throw new AuthenticationFailure('malformed_header');

    // The unverified issuer only selects WHICH registered issuer to verify against; it grants nothing.
    let issuer: unknown;
    try {
      issuer = decodeJwt(token).iss;
    } catch {
      throw new AuthenticationFailure('malformed_token');
    }
    if (typeof issuer !== 'string' || issuer.length === 0 || issuer.length > MAX_ISSUER_LENGTH) {
      throw new AuthenticationFailure('bad_issuer_claim');
    }

    const audience = await this.db.idpAudience(issuer);
    if (!audience) throw new AuthenticationFailure('unknown_issuer');

    let subject: unknown;
    try {
      const keys = await this.jwks.keysFor(issuer);
      const { payload } = await jwtVerify(token, keys, {
        issuer,
        audience,
        algorithms: ALGORITHMS,
        requiredClaims: ['sub', 'exp'],
        clockTolerance: CLOCK_TOLERANCE_SECONDS,
      });
      subject = payload.sub;
    } catch (err) {
      const code = (err as { code?: unknown }).code;
      throw new AuthenticationFailure(typeof code === 'string' ? `verify_failed:${code}` : 'verify_failed:keys_unavailable');
    }
    if (typeof subject !== 'string' || subject.length === 0 || subject.length > MAX_SUBJECT_LENGTH) {
      throw new AuthenticationFailure('bad_subject_claim');
    }

    // The ONLY source of tenant and account: the database, keyed by (issuer, subject).
    const account = await this.db.resolveAccount(issuer, subject);
    if (!account) throw new AuthenticationFailure('unknown_account');
    return { tenantId: account.tenantId, accountId: account.accountId, kind: account.kind };
  }
}
