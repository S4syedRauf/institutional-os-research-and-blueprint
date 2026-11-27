# AGENTS.md — rules for any engineer or AI agent working in `platform/`

Read in this order before touching code:
0. `HANDOFF.md` — continuation prompt, access, what is built and where.
1. `CHANGELOG.md` — **"Resume here"** block at the top: current gate, last completed task, next task, open questions.
2. `CONSTRAINTS.md` — the quality bar. Do not weaken it to make a change pass.
3. `spec/capability-map.md`, then the spec for the module you are working on (`spec/SPEC-*.md`).
4. `tasks/plan.md` and `tasks/todo.md` — pick the first unchecked task.
5. `docs/decisions/` — ADRs. Write a new ADR for any decision that is expensive to reverse.

Workflow: addyosmani/agent-skills lifecycle — spec → plan → build in thin vertical slices → test (red/green) → review → commit → update `CHANGELOG.md` → push.

UI rule: every screen is built only from the **Spike Admin UI System** (github.com/ssrauf/spike-admin-ui-system, the Spike Admin group only — not the other component groups in that repository). The core is vendored verbatim in `apps/web` (upstream commit in `apps/web/SPIKE_COMMIT`); read `apps/web/SPIKE-PROVENANCE.md` first. Never hand-edit a vendored file: change `apps/web/scripts/adapt-spike-core.py`. New screens go in `apps/web/src/modules/ios-<id>/` (README.md, routes.tsx, images.ts, pages/) and must pass `src/config/conformance.test.ts` (theme tokens only, icons via `@/icons`, images via `<ImageSlot id>`, header comment) in light, dark and RTL.

Hard rules:
- Touch tenant data only through `withTenant()` (`packages/db/src/tenant.ts`). Never connect the API as a table owner or a BYPASSRLS role.
- Every new table with tenant data: `tenant_id`, RLS enabled **and forced**, policies, and a negative test. The guard test in `db/test/rls.test.ts` fails otherwise.
- Never log tokens or personal data. Never commit secrets.
- No brand name in code; the codename is `institution-os` until the naming gate clears.
