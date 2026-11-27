# Constraints
Last reviewed: 2026-11-27 (initial, set from the v3 blueprint Gate 0 criteria; agent-skills constraint-driven-development defaults)

## Floor (always enforced)
- No new suppression comments: `@ts-ignore`, `@ts-expect-error` without a reason, `eslint-disable`.
- No unimplemented stubs (`throw new Error("Not implemented")`, empty `catch {}`).
- No skipped (`.skip`, `.only`) or deleted tests without a reason in the commit message.
- No secrets in source; `.env*` is gitignored.
- Isolation tests (`db/test/rls.test.ts`, `apps/api/test/isolation.redteam.test.ts`) are never weakened or removed.
- This file is not weakened to make a change pass.

## Enforced with numbers
| Dimension | Rule | Checked by | Runs at |
|---|---|---|---|
| Types | zero errors, `strict` | `pnpm typecheck` | every task, CI |
| Tests | 100% passing | `pnpm test` | every task, CI |
| Tenant isolation | every `tenant_id` table has RLS enabled + forced | `db/test/rls.test.ts` | every commit, CI |
| Migrations | apply cleanly from an empty database | `db/test/global-setup.ts` | every test run, CI |
| Dependencies | no high/critical advisories in runtime deps | `pnpm audit --prod --audit-level high` | CI |

## Measured, not yet enforced (targets from v3 Gate 1)
| Metric | Target |
|---|---|
| First register by an untrained teacher | < 10 minutes |
| Attendance "all present + exceptions" | < 3 seconds |
| Lost attendance records in a 5-day offline test | 0 |
| Accessibility | WCAG 2.2 AA, zero critical/serious axe findings (from first UI) |
| Page weight on 3G / 2 GB RAM | budgets set with the first UI slice |

## Exceptions
None.
