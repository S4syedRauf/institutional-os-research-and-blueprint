# Spec: API skeleton and request identity (Gate 0, task T4)

Status: approved for build (continuation of `SPEC-trust-spine.md`; owner handoff 27 Nov 2026)
Parent spec: `SPEC-trust-spine.md` (success criteria 1–3 depend on this slice). ADRs: 0002, 0003, 0004.
Modules: `identity`, `health`, `tenancy` (HTTP edge only). See `capability-map.md`.

## Objective
A running HTTP API in which **no request can reach tenant data unless a verified identity has been mapped to exactly one tenant and one account by the database**, and in which every data access runs inside `withTenant()`.

## Request identity flow (the only path to a `RequestContext`)
1. `Authorization: Bearer <jwt>` is required on every route except those marked `@Public()` (default deny: a global guard).
2. The unverified `iss` claim is read **only** to choose which registered issuer to verify against. It grants nothing.
3. `app.idp_audience(iss)` (migration 0004) returns the audience registered for that issuer in `tenant_idp`, or no row. Unknown issuer → 401.
4. `jose.jwtVerify` checks the signature against that issuer's JWKS and `iss`, `aud`, `exp`, `nbf`. Allowed algorithms are asymmetric only (`RS256`, `PS256`, `ES256`, `EdDSA`); `none` and `HS*` are never accepted. `sub` and `exp` are required.
5. `app.resolve_account(iss, sub)` returns `(tenant_id, account_id, kind)` for an enabled account, or no row. No row → 401.
6. `RequestContext = { tenantId, accountId, kind }` is built from step 5 **only**. No claim, header, query or body field can set the tenant or the account.
7. Handlers call `TenantDb.run(ctx, fn)`, the only exported way to obtain a database connection with tenant context (`withTenant()` underneath).

## Endpoints in this slice
| Route | Auth | Result |
|---|---|---|
| `GET /health` | public | `200 {"status":"ok"}` — liveness; touches nothing |
| `GET /health/ready` | public | `200 {"status":"ok"}` if the database answers, else `503` with the standard error shape |
| `GET /v1/me` | bearer | `200 { tenant:{id,slug,name}, account:{id,kind}, roles:[{role,scopePath,validFrom,validTo}] }` read inside `withTenant()` |

Error shape everywhere: `{ "error": { "code": string, "message": string, "details"?: unknown } }`. Authentication failures are **all** `401 UNAUTHENTICATED` with one generic message and `WWW-Authenticate: Bearer` (no oracle for which check failed; the reason is logged server-side without the token).

## Threat model (STRIDE over the one trust boundary: the HTTP bearer token)
| Threat | Abuse case | Control | Test |
|---|---|---|---|
| Spoofing | Unsigned (`alg:none`) token | algorithm allowlist | auth.test |
| Spoofing | HS256 token signed with the public key as secret (algorithm confusion) | asymmetric-only allowlist | auth.test |
| Spoofing | Attacker runs their own IdP and claims a trusted `iss` | keys come from the registered issuer's JWKS, not the token | auth.test |
| Spoofing | Valid token from issuer B with the `sub` of an account in tenant A | `resolve_account(iss, sub)` is keyed by both | auth.test |
| Tampering | Token carries `tenant_id` / `account_id` claims of another tenant | context built only from the database lookup; claims ignored | auth.test |
| Elevation | Disabled or unknown account holds a valid token | `resolve_account` excludes disabled; no row → 401 | auth.test |
| Replay | Expired token, not-yet-valid token | `exp`, `nbf` enforced; tolerance 30 s | auth.test |
| Info disclosure | Error text reveals which check failed or echoes the token | single generic 401; token never logged | auth.test |
| Info disclosure | Stack trace on error | global exception filter returns the standard shape | auth.test |
| Cross-request leak | Pooled connection carries tenant A context into tenant B request | `withTenant()` uses transaction-local settings; concurrency test on a pool of 1 | auth.test |
| DoS | Oversized `Authorization` header | server header limit → 4xx, never 5xx | auth.test |
| SSRF | An issuer URL stored in `tenant_idp` points at an internal service | https required outside tests, discovery document must repeat the issuer, JWKS fetched with timeout. **Residual risk:** private-address filtering is not implemented; recorded in CHANGELOG, to be closed before an operator can self-register issuers (Gate 2) | discovery test (partial) |

## Boundaries
- Always: write the failing test first; all SQL through `withTenant()` or the two pre-auth functions; validate environment with zod at start-up (fail fast).
- Ask first: adding a table; widening what `app.idp_audience` returns; accepting a new signing algorithm.
- Never: read tenant or account from a token claim; log a token, a subject or a personal field; connect the API as an owner or BYPASSRLS role.

## Success criteria (acceptance for T4)
1. `GET /health` → 200 without a token.
2. Every protected route returns 401 for: no header, wrong scheme, malformed token, `alg:none`, HS256 confusion, wrong signature key, wrong audience, unregistered issuer, expired, not-yet-valid, missing `sub`, missing `exp`, disabled account, unknown subject.
3. A valid token yields 200 on `GET /v1/me` with the tenant and account **from the database**, whatever extra claims it carries.
4. A valid issuer-B token carrying a tenant-A subject yields 401.
5. Two concurrent requests for different tenants on a single pooled connection each see only their own tenant.
6. `app.idp_audience()` exposes nothing but the audience and cannot be used to list issuers (db test).
7. `pnpm typecheck` and `pnpm test` include `apps/api`; CI green.

## Out of scope for T4
Grants/relationships/person endpoints (T5), refresh/session handling (the web BFF, later), rate limiting (before Gate 1 exit, with a shared store), private-address SSRF filter (Gate 2).
