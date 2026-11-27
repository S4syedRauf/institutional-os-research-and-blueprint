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
