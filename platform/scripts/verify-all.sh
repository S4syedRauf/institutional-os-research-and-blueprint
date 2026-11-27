#!/usr/bin/env bash
# scripts/verify-all.sh — the one local gate (MASTER-BRIEF 0.2), also exposed as `pnpm verify`.
#
# Nothing is pushed unless this exits 0. It runs, in order, and fails fast:
#   1. pnpm install --frozen-lockfile   (only when pnpm-lock.yaml differs from HEAD)
#   2. typecheck                        (db, api, web; TS strict)
#   3. lint                             (eslint --max-warnings 0, then the web lint)
#   4. tests                            (root Vitest: db + api + scripts, then web)
#   5. trust report + git diff --exit-code on the generated report
#   6. web build
#   7. pnpm audit --prod --audit-level high
#   8. git status --porcelain must be empty
#
# Step 8 is the one that catches the quiet failures: a build that rewrites dist/, a script that
# rewrites package.json, a test that leaves a file behind. If a step generates a tracked file, that
# file belongs in the commit — the gate says so instead of letting it drift.
#
# Requirements: PostgreSQL 17 reachable at $TEST_ADMIN_URL with a superuser, and $APP_DB_PASSWORD.
# Both have defaults in db/test/env.ts; export them explicitly in CI-like shells.
set -uo pipefail

cd "$(dirname "$0")/.."
ROOT="$(pwd)"
STEP=0
FAILED=0
LOG="${VERIFY_LOG:-$ROOT/.verify.log}"
: > "$LOG"

say() { printf '\n=== %s\n' "$*"; }
run() {
  local name="$1"; shift
  STEP=$((STEP + 1))
  say "[$STEP] $name"
  local start
  start=$(date +%s)
  if "$@" 2>&1 | tee -a "$LOG"; then
    printf -- '--- ok (%ss): %s\n' "$(( $(date +%s) - start ))" "$name"
    return 0
  fi
  FAILED=1
  printf -- '--- FAILED (%ss): %s\n' "$(( $(date +%s) - start ))" "$name"
  printf 'VERIFY FAILED at step %s: %s\n' "$STEP" "$name"
  printf 'full output: %s\n' "$LOG"
  exit 1
}

say "verify-all: $ROOT"
if [ -z "${TEST_ADMIN_URL:-}" ]; then
  printf 'note: TEST_ADMIN_URL is unset; the tests use the default in db/test/env.ts\n'
fi

# 1. install, only when the lockfile changed (a frozen install on every run costs ~20s for nothing)
if ! git diff --quiet HEAD -- pnpm-lock.yaml 2>/dev/null; then
  run "pnpm install --frozen-lockfile" pnpm install --frozen-lockfile
else
  say "[skip] pnpm install: pnpm-lock.yaml matches HEAD"
fi

run "typecheck" pnpm typecheck
run "lint (--max-warnings 0)" pnpm lint
run "tests (root: db + api + scripts, then web)" pnpm test
run "trust report" pnpm trust:report
run "trust report is committed (no diff)" git diff --exit-code -- apps/web/src/generated/trust-checks.json
run "web build" pnpm build
run "pnpm audit --prod --audit-level high" pnpm audit --prod --audit-level high

# 8. nothing may be left behind, tracked or untracked.
STEP=$((STEP + 1))
say "[$STEP] git status --porcelain is empty"
DIRTY="$(git status --porcelain)"
if [ -n "$DIRTY" ]; then
  printf '%s\n' "$DIRTY"
  printf 'VERIFY FAILED at step %s: the working tree is dirty after the gate\n' "$STEP"
  printf 'A generated file that is tracked belongs in the commit; an untracked one belongs in .gitignore.\n'
  exit 1
fi
printf -- '--- ok: working tree clean\n'

printf '\nVERIFY OK: %s steps, %s\n' "$STEP" "$(git rev-parse --short HEAD)"
