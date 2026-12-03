# P1 frontend discovery — request spine

**Repository inspected:** `/home/ubuntu/newrepo/platform`

**Scope:** read-only frontend discovery for the real platform repository. The fictional hosted demo at `/home/ubuntu/institutionos` was not used, edited, rebound, or treated as proof. No browser, frontend test, SQL, or Git operation was run. This report records observed source contracts and the smallest compatible P1 UI extension; it does not claim implementation or acceptance.

## Authority and references read

The mandated review scan was read first: `/home/ubuntu/institutionos-review/p1/P1-SKILL-SCAN-2026-12-03.md`. The mandatory provenance record was then read: [`apps/web/SPIKE-PROVENANCE.md`](/home/ubuntu/newrepo/platform/apps/web/SPIKE-PROVENANCE.md). The governing programme documents read were [`tasks/plans/24-MASTER-BUILD-PROMPT.md`](/home/ubuntu/newrepo/platform/tasks/plans/24-MASTER-BUILD-PROMPT.md), [`tasks/plans/25-TECHNICAL-ARCHITECTURE-GUIDE.md`](/home/ubuntu/newrepo/platform/tasks/plans/25-TECHNICAL-ARCHITECTURE-GUIDE.md), [`PROGRESS.md`](/home/ubuntu/newrepo/platform/PROGRESS.md), and [`tasks/docs/P1/P1-SKILL-SCAN-2026-12-03.md`](/home/ubuntu/newrepo/platform/tasks/docs/P1/P1-SKILL-SCAN-2026-12-03.md).

The relevant design references were read without executing acceptance: `web-design-engineer/SKILL.md`, `web-design-engineer/references/redesign-protocol.md`, `web-design-engineer/references/design-calibration.md`, and `web-design-engineer/references/browser-acceptance.md`. Accessibility and code-review guidance were also read. The repository ledger says P1 is the next phase and that no P1 source, test, UI change, or acceptance has yet been claimed.

## Executive finding

The existing web console is a Spike Admin/MUI React shell with a clean adapter seam, protected routes, read-only pages, local table pagination, and a live HTTP adapter that already normalizes several backend error shapes. The backend already exposes two non-person write surfaces—`POST /v1/role-grants` plus revoke, and `POST /v1/relationships`—but the frontend `PlatformApi`, mock adapter, HTTP adapter, and pages expose no write operation. P1 therefore has a low-risk vertical-slice starting point: add a role-grant create/revoke interaction to the existing Roles & Access page, using the existing `PlatformApi`/mock/live seam and existing Spike form/card/dialog vocabulary, while implementing the P1 request-spine guarantees beneath it.

The current UI is **not** cursor-aware at the page level: the live adapter follows cursors internally for people and relationships, while the pages receive complete arrays and `DataTable` paginates locally. Org units and role grants currently use only one adapter page. Any P1 cursor UI must be an explicit contract change, not an implicit redesign of `DataTable`.

## Existing frontend architecture and code paths

### Adapter and provider seam

- [`apps/web/src/data-access/platform-api.ts`](/home/ubuntu/newrepo/platform/apps/web/src/data-access/platform-api.ts) defines `PlatformApi` with `session`, `orgUnits`, `people`, `accounts`, `grants`, `relationships`, `auditEvents`, and `verifyAuditChain`. All methods are reads; there is no write method, mutation result, request key, or page/cursor type.
- [`apps/web/src/data-access/api.ts`](/home/ubuntu/newrepo/platform/apps/web/src/data-access/api.ts) owns the React context/hooks (`ApiProvider`, `useApi`, `useResource`) and `createMockApi()`. The mock is built from fixture arrays and has no stateful mutation API.
- [`apps/web/src/data-access/http.ts`](/home/ubuntu/newrepo/platform/apps/web/src/data-access/http.ts) owns the live adapter. It injects a token per request, sends `Authorization: Bearer`, uses `credentials: 'omit'`, rejects non-HTTP(S) base URLs, converts failures to `ApiError { status, code, message }`, and bounds aggregate cursor-following at `MAX_PAGES = 100`.
- [`apps/web/src/data-access/select.ts`](/home/ubuntu/newrepo/platform/apps/web/src/data-access/select.ts) selects demo mode when `VITE_API_URL` is unset and live mode otherwise; live mode fails closed if no token supplier is supplied.
- [`apps/web/src/App.tsx`](/home/ubuntu/newrepo/platform/apps/web/src/App.tsx) creates the OIDC manager only in live mode and injects `accessTokenFrom(manager)` into the HTTP adapter. Pages do not fetch directly.
- [`apps/web/src/data-access/contract.ts`](/home/ubuntu/newrepo/platform/apps/web/src/data-access/contract.ts) is the shared shape checker. It already enforces enums, non-empty identifiers, live `dateOfBirth === null`, and audit hash shape. [`contract.test.ts`](/home/ubuntu/newrepo/platform/apps/web/src/data-access/contract.test.ts) currently runs the mock contract and malformed-adapter negatives; it does not cover writes or cursor metadata.

### Current pages and routes

The route registry is [`apps/web/src/routes/moduleRoutes.ts`](/home/ubuntu/newrepo/platform/apps/web/src/routes/moduleRoutes.ts), assembled by [`apps/web/src/routes/Router.tsx`](/home/ubuntu/newrepo/platform/apps/web/src/routes/Router.tsx). Full-layout routes are wrapped once by `RequireAuth`; blank auth routes remain public.

| Route | Page/module | Observed behavior |
|---|---|---|
| `/` | `ios-overview/OverviewPage.tsx` | Parallel session/org/people/audit reads; loading and aggregate error state; dashboard cards and recent audit. |
| `/org/structure` | `ios-org/OrgStructurePage.tsx` | Parallel org/people/grants/accounts reads; tree selection and reach detail. It currently checks loading/readiness but does not render resource errors explicitly. |
| `/people` | `ios-people/PeoplePage.tsx` | People read, local search/kind/scope filters, local `DataTable` pagination. |
| `/relationships` | `ios-people/RelationshipsPage.tsx` | Relationships plus people read, local search/relation filters, local pagination. |
| `/access` | `ios-access/RolesAccessPage.tsx` | Grants/accounts/people/org reads, KPIs, local search/role filters, local pagination; no create/revoke controls. |
| `/audit` | `ios-audit/AuditLedgerPage.tsx` | Audit/accounts/people reads; local filters; explicit chain verification action with success/failure state. |
| `/auth/sign-in` | `ios-auth/SignInPage.tsx` | Public OIDC discovery/sign-in surface; no password collection. |
| `/auth/callback` | `auth/AuthCallbackPage.tsx` | Public OIDC callback. |

Navigation is data-driven in [`apps/web/src/config/navigation.ts`](/home/ubuntu/newrepo/platform/apps/web/src/config/navigation.ts). Existing labels and slugs are protected contracts. Roadmap entries are deliberately disabled rather than dead links.

### Existing table and form primitives

- [`components/ios/DataTable.tsx`](/home/ubuntu/newrepo/platform/apps/web/src/components/ios/DataTable.tsx) wraps TanStack Table, with Spike-derived 54px header/56px rows, global filtering, client sorting, client pagination, RTL-swapped chevrons, row count `data-testid="row-count"`, and accessible page-size/chevron labels.
- [`components/ios/Toolbar.tsx`](/home/ubuntu/newrepo/platform/apps/web/src/components/ios/Toolbar.tsx) provides Spike-styled `SearchField` and `FilterSelect`; search has an accessible name through `aria-label`.
- [`components/ios/index.tsx`](/home/ubuntu/newrepo/platform/apps/web/src/components/ios/index.tsx) provides `TonePill`, `PersonCell`, `EmptyState`, `LoadingRows`, `ErrorState`, `KpiCard`, `Ltr`, and other shared pieces. `ErrorState` currently renders `error.message` directly.
- Existing pages use `CustomTextField`, `CustomSelect`, MUI `Alert`, `Button`, `Card`, `ParentCard`, `ChildCard`, and theme tokens. No second table library or state library is present.

## Existing backend write surface usable by the smallest extension

Although this is a frontend discovery, the adapter-facing backend sources were inspected to avoid inventing an endpoint:

- [`apps/api/src/authz/authz.controller.ts`](/home/ubuntu/newrepo/platform/apps/api/src/authz/authz.controller.ts) already exposes:
  - `POST /v1/role-grants` → creates a grant and records `authz.grant.create` in the same transaction;
  - `POST /v1/role-grants/:id/revoke` → sets `valid_to = now()`, never deletes, and records `authz.grant.revoke`;
  - `POST /v1/relationships` → creates a relationship and records `authz.relationship.create`.
- Its input schemas are strict Zod objects. Unknown `tenantId`, `id`, or other smuggled fields are rejected; tenant context is not accepted from the client. Existing list/page handling uses `limit` 1–100 for relationships and `limit + 1` to calculate `nextCursor`.
- The existing backend write tests in [`apps/api/test/isolation.redteam.test.ts`](/home/ubuntu/newrepo/platform/apps/api/test/isolation.redteam.test.ts) prove authorization, cross-tenant refusal, validation, no-driver-message responses, audit coupling, revoke behavior, and cursor walking for the existing T5 surface.
- There is no `@RequirePermission`/permission decorator implementation found in the inspected API sources, and no `Idempotency-Key`/idempotency implementation was found. These are P1 obligations, not existing guarantees.

### Smallest proposed frontend extension (not implemented here)

Use the existing **Roles & Access** screen and the existing role-grant backend surface:

1. Add `createRoleGrant(input, requestKey)` and `revokeRoleGrant(id, requestKey)` to `PlatformApi` as typed mutations. Keep request-key handling inside the adapter, not in pages.
2. Implement both methods in `createMockApi()` with per-instance copied state so tests do not mutate shared fixture constants. Return the same response shape as live.
3. Implement both methods in `createHttpApi()` as `POST` calls to the already-existing routes, with `Idempotency-Key` on every write. Do not add `fetch` calls to a page.
4. Add a bounded form/dialog to `RolesAccessPage` using existing Spike/MUI primitives: account selector, role selector, scope-path selector, optional validity dates, submit, pending, success, permission/error, and retry states. Add revoke confirmation because revocation is a consequential action and the backend preserves history rather than deleting.
5. After a successful create/revoke (including an idempotent replay), update or invalidate the current grant resource and keep the user on `/access`; do not navigate to a new unregistered route. The response is authoritative; do not synthesize a grant locally from form values.
6. Keep the first P1 write non-person: role grants change access metadata, not person records. Do not invent person creation, consent, classification, or domain migrations in this slice.

This is the minimal extension recommendation, not an acceptance claim. The backend must first satisfy the P1 request-spine requirements around transaction context, idempotency, stable errors, and permissions before the UI can be certified against it.

## Stable error semantics the UI must preserve

The current backend error filter is [`apps/api/src/http/error.filter.ts`](/home/ubuntu/newrepo/platform/apps/api/src/http/error.filter.ts). Its envelope is `{ error: { code, message, details? } }`, with stable current codes including `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `VALIDATION_ERROR`, `RATE_LIMITED`, `UNAVAILABLE`, and `INTERNAL`. [`http.ts`](/home/ubuntu/newrepo/platform/apps/web/src/data-access/http.ts) accepts only uppercase underscore codes and suppresses raw bodies/stack text.

P1 requires the machine code to remain stable and never be reworded. UI behavior should branch on `ApiError.code`, never on `message` text:

| Code/status | UI meaning for the write dialog | Required behavior |
|---|---|---|
| `UNAUTHENTICATED` / 401 | Session is unavailable/expired | Stop mutation, announce sign-in required, use the existing auth path; do not retry blindly. |
| `FORBIDDEN` / 403 | Caller lacks permission or scope | Keep form values, show a safe permission message, do not claim the write occurred. |
| `NOT_FOUND` / 404 | Target is not visible or no longer exists | Show a neutral target-unavailable message; do not reveal whether another tenant owns it. |
| `CONFLICT` / 409 | Duplicate/conflicting write or idempotency conflict | Explain that the operation conflicts; distinguish a valid same-key replay only if the API exposes that distinction in its stable contract. |
| `VALIDATION_ERROR` / 422 | Invalid form or cursor/key input | Map `details.issues` to fields where paths are supplied; preserve safe generic fallback. |
| `UNAVAILABLE`/network/5xx | Service or network unavailable | Keep input and request key available for an intentional retry; never create a new key for the same user intent. |

The current `ErrorState` and audit verification error path display messages, so a P1 write surface needs a small safe error presenter that preserves code-driven semantics and uses `role="alert"`/`aria-live` for actionable failures. Do not render arbitrary server text as if it were a trusted field-level explanation.

## Idempotency-key replay UI semantics

The master24 P1 gate requires a replay of the same write to return an identical body and create exactly one row. The frontend contract should make that user-visible and testable:

- Generate one cryptographically random, opaque request key when the user commits one create/revoke intent.
- Reuse the same key for transport retries, refresh/retry buttons, and recoverable network failures for that intent. Do not generate a new key on every `fetch` attempt.
- Clear/retire the key only after a definitive success or a definitive user cancellation/new intent. A changed form is a new intent and must receive a new key.
- On a successful replay, treat the response as the canonical grant row and show the same success state as the first response; never append a duplicate optimistic row.
- Disable submit while the request is pending, expose a progress label, and make retry explicit. Do not silently retry a permission or validation failure.
- Mock and live adapters must exercise the same key contract. The mock should deduplicate by operation/key and return the same object for a replay, rather than merely pretending the network succeeded.
- A frontend component test should assert one visible row after double-submit/replay and that the response body is unchanged. The server-side P1 gate must assert one persisted row.

No current code provides any of these semantics; they are requirements for the extension.

## Cursor-following UI semantics

Observed current behavior:

- Backend list routes return `{ items, nextCursor }` (or audit's `nextBefore`).
- `createHttpApi().people()` and `.relationships()` follow cursors internally, capped at 100 pages, then expose arrays.
- `orgUnits()` and `grants()` currently consume only the first `items` page. Backend org units and grants also have legacy hard limits (`1000` and `500` respectively) in their current controllers.
- `DataTable` paginates the resulting array locally. Its `Page x of y` is a local page count, not a server cursor count.

For a P1 cursor-aware extension, keep the visual table vocabulary but introduce an explicit paged resource rather than mislabeling local pages:

- Request `limit` through the adapter and let the server clamp an absurd request such as `100000` to the accepted maximum; the UI must display/use the returned page, not assume the requested size was honored.
- Store the opaque `nextCursor` with the current query/filter/scope key. A changed filter, role, scope, or sort order invalidates the cursor chain and returns to the first page.
- “Next” is enabled only when `nextCursor` is non-null; “Previous” requires a cursor history stack (or a supported server previous cursor). Never decrement a page number and invent a cursor.
- Keep the cursor opaque. Do not parse, edit, concatenate, or place it in a path; the existing adapter test already protects URL encoding against parameter injection.
- Show loading state in the table controls, preserve already loaded rows while fetching the next page where safe, and announce page changes through an `aria-live` status. On cursor error, retain the current page and offer a stable-code retry.
- If the first slice remains aggregate-all, explicitly label pagination as local and do not claim server cursor proof. The P1 gate needs a contract/API test that follows enough seeded rows to prove every row is reachable exactly once; that proof is not present in the current web page tests.

## Accessibility and interaction findings

Positive existing patterns: full-layout protected pages go through one auth guard; forms use native MUI inputs/buttons; search controls have accessible names; the org tree has `aria-label="Organisation tree"`; table controls have labels; auth loading uses `role="status"`; OIDC sign-in does not collect passwords; auth tokens remain in memory while PKCE state is kept in session storage as documented by [`docs/decisions/0010-browser-auth-and-token-storage.md`](/home/ubuntu/newrepo/platform/docs/decisions/0010-browser-auth-and-token-storage.md).

Follow-up findings for a write slice:

- `OrgStructurePage` computes `ready` from data but does not surface `units.error`, `people.error`, `grants.error`, or `accounts.error`; a failed request can remain visually indistinguishable from a loading/incomplete state. This should be repaired only if the P1 change touches that shared loading/error pattern, with a stable-code presenter.
- `ErrorState` displays `error.message` directly and has no explicit live-region contract. For P1, use safe, code-driven copy and `role="alert"` or a dedicated `aria-live` region for mutation failures.
- A new dialog must use native labelled controls, `aria-invalid`, `aria-describedby`, field-level issue mapping, focus on the first invalid control after submit, visible focus, keyboard close/escape behavior, and a non-trapping return focus target. Confirmation for revoke must announce the affected grant without exposing hidden tenant data.
- Icon-only administrative indicators in current cells rely partly on `title`; any new icon-only control needs an explicit accessible name. Do not use color alone for permission/error/status meaning; existing pills include text and should remain so.
- Preserve RTL behavior: use theme direction and `Ltr` for UUIDs, dates, paths, and code-like tokens; do not hard-code left/right placement in the new form or dialog.

## Exact e2e/CI requirements to carry forward

The P1 phase acceptance is stated in [`tasks/plans/24-MASTER-BUILD-PROMPT.md`](/home/ubuntu/newrepo/platform/tasks/plans/24-MASTER-BUILD-PROMPT.md) and the ledger. It requires, in addition to the repository’s unchanged baseline and existing gates:

1. A `withTenantTx`-equivalent transaction helper with a test proving transaction-local tenant context does not leak between checkouts of one pooled client. The current helper is [`packages/db/src/tenant.ts`](/home/ubuntu/newrepo/platform/packages/db/src/tenant.ts), currently named `withTenant`, and uses `set_config(..., true)`.
2. A stable error envelope/machine-code contract that is never reworded. Existing error shape is a good starting point, but P1 has not yet proven the new request-spine codes/paths.
3. Cursor pagination with an absurd page-size request (the brief names `100000`) clamped to the server maximum, plus a follow-cursor proof that reaches all seeded rows exactly once and handles malformed/cross-tenant cursors safely.
4. `Idempotency-Key` accepted by every new write: replay of the same request/key returns an identical body and creates exactly one row. The phase gate explicitly names this one-row replay and the `100000`-row clamp.
5. A permission decorator/metadata contract on every route, with a test/lint proof. The inspected controllers currently use `@Controller`, `@Get`, and `@Post` but no permission decorator was found.
6. A lint rule forbidding direct `pool.query` outside the permitted pool/health/transaction boundaries. The inspected frontend must continue to use `PlatformApi`; pages must not call `fetch` or direct API URLs.
7. The vertical slice must include backend/API contract, both web adapters, the Spike-backed UI, component/contract coverage, and a live API adapter e2e path. Existing [`apps/api/test/web-adapter.e2e.test.ts`](/home/ubuntu/newrepo/platform/apps/api/test/web-adapter.e2e.test.ts) is the established real HTTP adapter/real API/database contract harness.
8. The existing browser CI contract must remain green. Read-only inspection of [`ops/e2e/browser-signin.spec.ts`](/home/ubuntu/newrepo/platform/ops/e2e/browser-signin.spec.ts) found seven serial Chromium assertions plus two negative controls: real redirect/PKCE, real Keycloak form, real code exchange/token, authenticated `/v1/me` and overview, localStorage contamination rejection, sessionStorage token absence, and genuine expiry → API 401 → visible IdP reauthentication. It has no retries and runs only in GitHub compose CI under [`playwright.config.ts`](/home/ubuntu/newrepo/platform/playwright.config.ts); it was not run here.
9. Do not claim browser acceptance from this code inspection. The browser-acceptance reference requires an executable harness only when explicitly requested; this delegated task expressly prohibited browser execution.

The current checkout inventory did not contain a `.github/workflows/` file even though repository documents describe a `platform-ci.yml` workflow. Do not infer current CI execution details from documentation alone; use the actual workflow/CI artifact available to the parent when the authorized implementation phase begins.

## Spike design read and five dials

```yaml
Design Read:
  artifact: protected institutional-console request-spine extension
  audience: institution/group administrators and access reviewers
  visual-language: restrained institutional data-first Spike Admin console
  mode: extension
  visual-variance: match existing system (approximately 3-4/10)
  motion-intensity: match existing system (approximately 2-3/10; state feedback only)
  information-density: 8/10 (operational access data and validity windows)
  asset-dependence: 2/10 (mature UI system; no new imagery needed)
  brand-fidelity: 10/10
```

Concrete consequences: keep the existing vertical/horizontal shell, `ParentCard`/`DataTable` proportions, MUI theme tokens, Plus Jakarta Sans, Solar/Tabler icon barrel, light/dark/RTL behavior, and compact operational density. Add novelty only in the bounded form/dialog states; no new palette, card language, animation system, image set, table library, route family, or shell. The image-first branch is not justified because this is an extension of a mature design system and the uncertainty is behavioral/contractual, not visual.

## Protected contracts

The following must not change silently:

- Existing route slugs and primary labels: `/`, `/org/structure`, `/people`, `/relationships`, `/access`, `/audit`, `/auth/sign-in`, and `/auth/callback`; disabled roadmap entries remain disabled.
- Spike provenance boundary: only the vendored Spike Admin group; no Materialm/Hugeicons/shadcn/Tailwind/second UI system. Vendored files are not hand-edited; adaptations go through the existing script.
- `PlatformApi` as the only page data boundary; both `createMockApi()` and `createHttpApi()` must satisfy the shared contract.
- Existing live restrictions: `dateOfBirth` remains `null`/omitted in live data until its later classification phase; tenant/account identity comes from the server context, not a UI body field.
- OIDC code+PKCE behavior and storage: access/refresh/id tokens remain in memory; do not move them to localStorage or sessionStorage. The existing browser selectors and two storage negative controls remain protected.
- `DataTable`, `Toolbar`, theme-token styling, icon barrel usage, `ImageSlot` registry, dark mode, RTL bidi isolation, and existing labels/test selectors such as `data-testid="row-count"`.
- Stable server error codes and neutral visibility behavior: do not expose foreign/invisible identifiers or raw driver/server messages.
- Synthetic-only demo fixtures and honest demo banner; no production data, hosted demo, or generated trust evidence may be substituted for the real platform.
- Persistent state keys and public component APIs, including the customizer storage key and shared component props, unless an explicit contract change is recorded.

## Suggested implementation file map (for a later authorized phase)

This is a proposed smallest file set, not a change made by this discovery:

- `apps/web/src/data-access/platform-api.ts` — typed mutation and, if needed, explicit paged-list contract.
- `apps/web/src/data-access/api.ts` — stateful per-instance mock mutations and React resource invalidation strategy.
- `apps/web/src/data-access/http.ts` — POST transport, stable `ApiError`, `Idempotency-Key`, and response validation.
- `apps/web/src/data-access/contract.ts` plus `contract.test.ts` — mutation/result and pagination parity checks.
- `apps/web/src/data-access/http.test.ts` — header, key replay, stable error, clamp/cursor encoding cases.
- `apps/web/src/modules/ios-access/pages/RolesAccessPage.tsx` — bounded create/revoke UI and accessible states.
- `apps/web/src/components/ios/*` only if a narrowly shared safe error/submit-state primitive is justified; do not redesign `DataTable` incidentally.
- Existing API controller/error/transaction/permission files and P1 tests — owned by the backend implementation path, not this read-only report.
- Existing `ops/e2e/browser-signin.spec.ts` should be preserved; any new request-spine e2e must use the project’s existing CI/Playwright contract and be separately evidenced.

## What was not done / blockers

- No source, test, CI, SQL, Git, or browser changes were made.
- No browser acceptance, responsive inspection, visual regression, or runtime console claim was made.
- No P1 idempotency, transaction-local isolation, 100000 clamp, permission metadata, or cursor-following acceptance was claimed; those controls are absent or not proven in the inspected frontend boundary.
- The existing backend role-grant and relationship writes are not yet safe to present as P1-complete because the inspected source has no idempotency-key handling and no permission decorator metadata.
- The implementation attach/rebind limitation remains unchanged; the separate managed web tools are bound to the fictional demo and were not used as platform proof.

**Skills:** Applied the mandated P1 scan dispositions; loaded and followed accessibility, web-design-engineer, redesign-protocol, design-calibration, browser-acceptance, and code-reviewer guidance for this read-only discovery. No browser acceptance or test skill execution was triggered because the task explicitly prohibited browser/tests. No source repository or demo repository was edited.
