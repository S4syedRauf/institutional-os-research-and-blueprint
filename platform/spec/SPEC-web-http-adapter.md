# SPEC — UI2: HTTP adapter for `PlatformApi`, and the API reads it needs

Status: accepted for UI2 · Builds on `SPEC-authz-http.md` (T5) and the web contract
`apps/web/src/data-access/api.ts` (`PlatformApi`).

## 1. Objective

The web console talks only to `PlatformApi`. Today a mock satisfies it. UI2 adds a
second adapter, `createHttpApi()`, that satisfies the **same** contract against
`apps/api` with an OIDC bearer token, so pages change nothing. The API gains the few
reads the contract needs and does not yet serve. No new authorisation logic: row-level
security still decides what each caller sees.

## 2. API additions (all bearer-protected, `/v1`)

| Route | Purpose | Notes |
|---|---|---|
| `GET /me` (extended) | adds `displayName` (the account's person name, or `null`) | additive |
| `GET /accounts` | accounts the caller may see (own, plus accounts holding grants inside the caller's admin reach) | RLS `account_read`; `issuer`, `subject` are admin-only by that policy |
| `GET /relationships?limit&cursor` | relationships the caller may see, keyset by id | avoids one request per person |
| `GET /audit-events?limit&before` | newest first, `limit` 1..200 (default 100), `before` = sequence number | RLS `audit_read`; hashes as lowercase hex |
| `GET /audit/verification` | result of `app.verify_audit_chain(tenant)` | only for callers who can read the ledger; others get 403 |

Migration `0006` fixes a Gate 0 mismatch found while building this: the `audit_read`
comment promises "admin **or auditor**", but the policy used `admin_reach()`, which
excludes `auditor`, so the role that exists to review the ledger could not read it.
`app.can_read_audit()` (SECURITY DEFINER, owned by `ios_definer`) returns true for an
admin grant or an `auditor` grant that is currently valid.

## 3. Adapter rules

1. `createHttpApi({ baseUrl, getToken, fetch? })`. The token comes from an injected function, never from a global, and is sent only as `Authorization: Bearer …` to `baseUrl`.
2. `credentials: 'omit'`; no cookies, so no ambient authority and no CSRF surface.
3. A non-2xx response throws `ApiError { status, code }` built from the standard error body. The body text is never shown raw.
4. No token means `ApiError(401)` without a network call.
5. `people()` pages through `/persons` (limit 100, hard stop at 100 pages) and joins accounts and org units client-side. `dateOfBirth` is `null` (the API omits it; T7 decides who may see it). `email` is `''`/`null` until Gate 1 contact details exist; the schema has no email column.
6. `mode` is `'live'`.
7. `App.tsx` chooses the adapter from `VITE_API_URL`; unset means the mock. The edit is made in `scripts/adapt-spike-core.py`, never by hand.

## 4. CORS (needed because the console and the API are different origins)

`CORS_ORIGINS` is a comma-separated list of exact origins; **default is empty (no
cross-origin access)**. Only an exact, listed origin is echoed back (never `*`, never
reflected from an unlisted origin); `Vary: Origin` always; `Allow-Credentials` is never
sent; preflight answers `204` with methods `GET, POST` and headers `Authorization,
Content-Type` for a listed origin and `403` otherwise.

## 5. Threat model additions

| # | Threat | Control | Test |
|---|---|---|---|
| UI2-1 | Token sent to the wrong host | adapter uses only `baseUrl`; absolute URLs are never built from API data | web `http.test.ts` |
| UI2-2 | Token missing leaks a request | 401 before any fetch | web `http.test.ts` |
| UI2-3 | Non-admin reads the audit ledger or verifies it | RLS + `can_read_audit()` gate | `audit-http.test.ts` |
| UI2-4 | An auditor cannot review the ledger | migration 0006 | `db/test/audit-reader.test.ts` |
| UI2-5 | Any origin reads the API from a browser | exact-match allowlist, default empty | `cors.test.ts` |
| UI2-6 | Tenant B sees tenant A's accounts/audit/relationships | RLS | `audit-http.test.ts` |
| UI2-7 | Pages break when the live API answers | one contract suite run against both adapters; the real adapter is exercised against the real API and database | `web-adapter.e2e.test.ts` |

## 6. Success criteria

Failing tests first, then green: `db/test/audit-reader.test.ts`, `apps/api/test/{audit-http,cors,web-adapter.e2e}.test.ts`,
`apps/web/src/data-access/http.test.ts`; full gate and CI green; mutation checks on the
audit gate, the CORS match, and the token host.

## 7. Out of scope (recorded)

Browser OIDC sign-in: **shipped in T-1.1** (ADR-0010). The live adapter now takes an injected
`getToken()` backed by the in-memory OIDC session (`src/auth`); the `sessionStorage['ios.token']`
path was deleted, not flagged off. Audit scoping by org unit (today any admin, even campus-level, reads
the tenant-wide ledger): an owner decision, recorded in the CHANGELOG.
