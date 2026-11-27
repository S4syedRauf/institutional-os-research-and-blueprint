# ADR-0010: Browser sign-in — OIDC code + PKCE, token in memory; the BFF is the Gate 2 upgrade
## Status
Accepted (owner decisions D1 and D3, hardening Phase 1)
## Date
2026-11-27
## Context
Until T-1.1 the console had two fake sign-in buttons (`navigate('/')`) and a development back door that read a bearer token from `sessionStorage['ios.token']`. A real institution needs the browser to obtain a token from the institution's identity provider and send it to the API (ADR-0004: the API verifies bearer JWTs only). Where that token lives in the browser decides how much damage a cross-site-scripting (XSS) bug can do. Children's records are personal data under India's Digital Personal Data Protection Act 2023 (DPDP) and equivalent laws (GDPR, FERPA); a token that can be exfiltrated is a data-breach path.
## Decision
1. **Library:** `oidc-client-ts` 3.5.0, exact pin, the only dependency added in Phase 1 (D1). Flow: authorisation code with PKCE (S256), no implicit flow, no client secret (public client).
2. **Token storage (D3):** the user object (access, refresh and id tokens) lives **in memory only** (`InMemoryWebStorage`, `src/auth/manager.ts`). `sessionStorage` holds only the single-use PKCE `code_verifier` and `state`, which the library deletes when the callback completes. `localStorage` is never used for auth (the library default for the state store is `localStorage`, so it is set explicitly). Nothing is persisted across a hard reload: the page re-authenticates silently through the IdP's own SSO session.
3. **Renewal:** `automaticSilentRenew` using the refresh token held in memory; the realm rotates refresh tokens (`revokeRefreshToken`, reuse 0). We do not request `offline_access`.
4. **Guard:** every route in the full layout is wrapped in `RequireAuth` (`src/routes/Router.tsx`); an unauthenticated visit is sent to the IdP and returns to the page asked for. `/auth/callback` and `/auth/sign-in` are the only public routes.
5. **Fail closed:** `VITE_API_URL` unset = *demo mode* (fictional data, nothing to protect, no sign-in). `VITE_API_URL` set without `VITE_OIDC_AUTHORITY` and `VITE_OIDC_CLIENT_ID`, or with a non-https authority (loopback excepted), refuses to start.
6. **Dev IdP:** `ops/keycloak/realm-export.json` — one realm, one public client, one dev user fixture, no secrets. The access token carries `aud = institution-os`, matching `tenant_idp.audience` (ADR-0004).
## Alternatives Considered
- **Backend-for-frontend (BFF) with an httpOnly, SameSite cookie** — the browser never holds a token. Strictly safer against XSS, but adds a stateful server component (session store, CSRF defence, logout fan-out) the Gate 0 deployment does not have. **This is the Gate 2 upgrade.**
- **Token in `sessionStorage`/`localStorage`** — survives reload but is readable by any script on the page; rejected.
- **Hand-written PKCE** — error-prone in exactly the places a library has been reviewed; rejected.
## Consequences
- **Residual risk (accepted, named):** while a tab is open, an XSS bug can read the in-memory token or call the API as the user. Memory storage removes persistence and casual exfiltration; it does not stop a script already running in the page. Mitigations that exist: strict API CORS allow-list, short access-token life (5 min), refresh-token rotation, MUI/React output escaping, `pnpm audit` in CI. A content-security-policy header is a deployment task (T-1.2 web image) and is not yet proven by a test.
- **DPDP position:** a **pilot with real children's data requires the BFF, or a signed DPDP risk acceptance by the institution (data fiduciary)**. Demos with synthetic data are fine on this design. This is a condition for Gate 2, not a footnote.
- A hard reload costs one redirect round-trip (IdP session cookie → new code → token). Acceptable.
- Sign-out ends the IdP session (RP-initiated logout), not just the console page.
## Verification
`apps/web/src/auth/auth.e2e.test.tsx` (redirect → code exchange → guarded page with `Authorization: Bearer`, no token in either storage), `guard.test.tsx` (guard states, fail-closed config, source rules). Evidence, not formal proof; the live Keycloak round trip runs in the T-1.2 compose job.
