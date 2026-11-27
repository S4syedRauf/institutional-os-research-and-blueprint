# ADR-0004: Identity through standard OIDC tokens

## Status
Accepted

## Date
2026-11-27

## Context
v3 Gate 0 requires OIDC/SAML/passkeys and federation with an institution's own IdP. Docker is not available in the build sandbox, so Keycloak cannot run in tests.

## Decision
The API accepts only bearer JWTs from issuers registered in `tenant_idp`, verified against the issuer's JWKS (`jose`), checking `iss`, `aud`, `exp`, `nbf`. Account resolution `(iss, sub) → account` happens in the database (`app.resolve_account`). Passkeys, MFA and SAML brokering are delegated to the IdP (Keycloak or ZITADEL; `ops/compose.yaml`). Tests run a local JWKS.

## Alternatives Considered
Building our own password/passkey server: security risk and duplicated effort; rejected. Session cookies only: the mobile apps need bearer tokens; the web app will use a BFF cookie later.

## Consequences
Any OIDC IdP works; an institution can federate its Google Workspace/Microsoft Entra directly.

## Amendment 2026-11-27 (T4)
- **Pre-login issuer lookup.** `tenant_idp` is invisible without a tenant context, so the API learns an issuer's audience through one narrow SECURITY DEFINER function, `app.idp_audience(issuer)` (migration 0004): one exact issuer in, one audience out; it cannot list issuers or name their tenant.
- **Algorithms:** only RS256, PS256, ES256 and EdDSA. `none` and HS* are refused even when a JWKS publishes keys without `alg` (tested with an RSA key and an RS512 token).
- **Discovery:** keys are found through OIDC discovery (`{issuer}/.well-known/openid-configuration`); the document must repeat the issuer exactly (https://openid.net/specs/openid-connect-discovery-1_0.html#ProviderConfigurationValidation), redirects are refused, https is required unless `OIDC_ALLOW_INSECURE_HTTP=true`, and discovery is cached for an hour.
- **Residual risk (SSRF):** issuer URLs are written to `tenant_idp` by operators, not by tokens, but private-address filtering of those URLs is not implemented. It must be closed before an institution can self-register an issuer (Gate 2).

