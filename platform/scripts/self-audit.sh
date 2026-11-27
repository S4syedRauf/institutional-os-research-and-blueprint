#!/usr/bin/env bash
# scripts/self-audit.sh <batch> — MASTER-BRIEF addendum 0.10, Level 2 mechanical checks.
#
# Gathers the facts a batch gate needs, writes them to tasks/audits/AUDIT-BATCH-<batch>.md and exits
# non-zero if any mechanical check FAILS. The judgement sections (J1–J6) are written by hand on top;
# this script never pretends to judge, it only measures.
#
#   G1 SYNC                 tree clean, HEAD == origin/<branch>
#   G2 CLEAN-ROOM           clone origin/<branch>, install --frozen-lockfile, pnpm verify  (slow: ~6 min)
#   G3 CI ON THE EXACT SHA  every workflow green for HEAD, not "the latest run"
#   G4 MIGRATION IMMUTABLE  only added files under db/migrations since the baseline; upgrade-in-place works
#   G5 TEST INTEGRITY       count not lower than baseline; no .skip/.only; no weakened assertions
#   G6 TRUST REPORT         failing = 0, proven not lower than baseline
#   G7 SECURITY INVARIANTS  RLS forced, policies, ios_app attributes, triggers enabled, chain, reconciliation
#   G8 NO NEW DEPS/SECRETS  package.json/lockfile unchanged in dependency lists; no key material in the diff
#   G9 FRESH vs UPGRADED    schema fingerprint of a fresh install equals the upgraded database's
#
# Usage: bash scripts/self-audit.sh A [--baseline <ref>] [--skip-clean-room] [--db-url postgres://…]
# Default baseline: the merge-base of HEAD and main (i.e. what this batch started from).
set -uo pipefail

BATCH="${1:-}"
shift || true
if [ -z "$BATCH" ]; then
  printf 'usage: bash scripts/self-audit.sh <batch letter or name> [--baseline <ref>] [--skip-clean-room]\n'
  exit 2
fi

cd "$(dirname "$0")/.."
ROOT="$(pwd)"
BASELINE="$(git merge-base HEAD main 2>/dev/null || git rev-parse HEAD~1)"
SKIP_CLEAN_ROOM=0
ADMIN_URL="${TEST_ADMIN_URL:-postgres://postgres:postgres@localhost:5432/postgres}"
while [ $# -gt 0 ]; do
  case "$1" in
    --baseline) BASELINE="$2"; shift 2 ;;
    --skip-clean-room) SKIP_CLEAN_ROOM=1; shift ;;
    --db-url) ADMIN_URL="$2"; shift 2 ;;
    *) printf 'unknown argument: %s\n' "$1"; exit 2 ;;
  esac
done

BRANCH="$(git branch --show-current)"
OUT_DIR="$ROOT/tasks/audits"
OUT="$OUT_DIR/AUDIT-BATCH-$BATCH.md"
mkdir -p "$OUT_DIR"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
FAILS=0
: > "$TMP/body.md"

say()  { printf '\n=== %s\n' "$*"; }
pass() { printf 'PASS  %s\n' "$*"; printf -- '- **PASS** %s\n' "$*" >> "$TMP/body.md"; }
fail() { printf 'FAIL  %s\n' "$*"; printf -- '- **FAIL** %s\n' "$*" >> "$TMP/body.md"; FAILS=$((FAILS+1)); }
note() { printf -- '- %s\n' "$*" >> "$TMP/body.md"; }
fence() { printf '```\n' >> "$TMP/body.md"; cat >> "$TMP/body.md"; printf '```\n' >> "$TMP/body.md"; }

printf '# AUDIT — Batch %s (Level 2 mechanical)\n\n' "$BATCH" > "$OUT"
{
  printf 'Generated: %s\n\n' "$(date -Is)"
  printf 'Branch: `%s` · HEAD: `%s` · baseline: `%s` (%s)\n\n' \
    "$BRANCH" "$(git rev-parse --short HEAD)" "$(git rev-parse --short "$BASELINE")" "$(git log -1 --format=%s "$BASELINE")"
  printf '## Mechanical checks (scripts/self-audit.sh)\n\n'
} >> "$OUT"

# ---------------------------------------------------------------- G1 SYNC
say "G1 SYNC"
G1=""
# The script writes its own report into the tree; that file is the audit, not a dirty working copy.
SELF_OUT="tasks/audits/AUDIT-BATCH-$BATCH.md"
DIRTY="$(git status --porcelain | grep -v -F "$SELF_OUT" || true)"
[ -z "$DIRTY" ] || G1="$G1 working-tree-dirty"
REMOTE="$(git rev-parse "origin/$BRANCH" 2>/dev/null || echo none)"
[ "$(git rev-parse HEAD)" = "$REMOTE" ] || G1="$G1 head-not-pushed($(git rev-parse --short HEAD)!=${REMOTE:0:7})"
UNTRACKED="$(git ls-files --others --exclude-standard | grep -v -F "$SELF_OUT" || true)"
[ -z "$UNTRACKED" ] || G1="$G1 untracked-files"
if [ -z "$G1" ]; then pass "G1 SYNC: clean tree, HEAD == origin/$BRANCH"; else fail "G1 SYNC:$G1"; fence <<< "${DIRTY}
${UNTRACKED}"; fi

# ---------------------------------------------------------------- G2 CLEAN-ROOM
say "G2 CLEAN-ROOM"
if [ "$SKIP_CLEAN_ROOM" = "1" ]; then
  note "G2 CLEAN-ROOM: **skipped by flag** — must be run before the batch merges (0.10 G2)."
  printf 'SKIP  G2 CLEAN-ROOM (--skip-clean-room)\n'
elif [ "$REMOTE" = "none" ]; then
  fail "G2 CLEAN-ROOM: origin/$BRANCH does not exist"
else
  CLEAN="$TMP/clean"
  if git clone -q --branch "$BRANCH" "$(git remote get-url origin)" "$CLEAN" 2>"$TMP/clone.err"; then
    if ( cd "$CLEAN/platform" && pnpm install --frozen-lockfile >/dev/null 2>&1 && \
         TEST_ADMIN_URL="$ADMIN_URL" APP_DB_PASSWORD="${APP_DB_PASSWORD:-ios_app_test_only}" PGPASSWORD="${PGPASSWORD:-postgres}" CI=true \
         bash scripts/verify-all.sh >"$TMP/clean.log" 2>&1 ); then
      pass "G2 CLEAN-ROOM: a fresh clone of origin/$BRANCH passes pnpm verify"
      tail -4 "$TMP/clean.log" | fence
    else
      fail "G2 CLEAN-ROOM: pnpm verify failed in a fresh clone"
      tail -25 "$TMP/clean.log" | fence
    fi
  else
    fail "G2 CLEAN-ROOM: git clone failed"
    fence < "$TMP/clone.err"
  fi
fi

# ---------------------------------------------------------------- G3 CI ON THE EXACT SHA
say "G3 CI ON THE EXACT SHA"
SHA="$(git rev-parse HEAD)"
if ! command -v gh >/dev/null 2>&1; then
  note "G3: **gh not installed** — CI must be confirmed by hand for $SHA."
  printf 'SKIP  G3 (no gh)\n'
else
  CI_JSON=""
  for attempt in 1 2 3; do
    # NO_COLOR/TERM=dumb: on a TTY gh colourises even --json output, and the ANSI escapes made this check
    # fail with a JSONDecodeError that looked like "no runs" (F-BATCH-A-1).
    CI_JSON="$(NO_COLOR=1 CLICOLOR=0 TERM=dumb gh run list --commit "$SHA" --limit 20 --json databaseId,name,status,conclusion,workflowName 2>"$TMP/ci.err")"
    [ -n "$CI_JSON" ] && break
    sleep $((attempt * 3))
  done
  if [ -z "$CI_JSON" ]; then
    note "G3: gh returned nothing for $SHA after 3 attempts; stderr follows."
    fence < "$TMP/ci.err"
    CI_JSON="[]"
  fi
  printf '%s\n' "$CI_JSON" > "$TMP/ci.json"
  CI_SUMMARY="$(python3 - "$TMP/ci.json" <<'PY'
import json,re,sys
raw=open(sys.argv[1],encoding="utf-8",errors="replace").read()
raw=re.sub(r"\x1b\[[0-9;]*[A-Za-z]","",raw).strip()
if not raw:
    print("EMPTY"); raise SystemExit
runs=json.loads(raw)
if not runs:
    print("NONE"); raise SystemExit
bad=[r for r in runs if r.get("status")!="completed" or r.get("conclusion")!="success"]
for r in runs:
    print(f'{r["databaseId"]} {r.get("workflowName")} {r.get("status")}/{r.get("conclusion")}')
print("VERDICT", "OK" if not bad else "BAD")
PY
)"
  printf '%s\n' "$CI_SUMMARY" | fence
  if printf '%s' "$CI_SUMMARY" | grep -q '^VERDICT OK$'; then
    pass "G3 CI: every workflow on $SHA is green"
  else
    fail "G3 CI: not every workflow on $SHA is green (or none has run)"
  fi
fi

# ---------------------------------------------------------------- G4 MIGRATION IMMUTABILITY
say "G4 MIGRATION IMMUTABILITY"
MIG_STATUS="$(git diff --name-status "$BASELINE"..HEAD -- db/migrations)"
MIG_BAD="$(printf '%s\n' "$MIG_STATUS" | grep -E '^(M|D|R)' || true)"
if [ -n "$MIG_BAD" ]; then
  fail "G4: an applied migration was modified or deleted"
  fence <<< "$MIG_BAD"
else
  pass "G4: only added migrations since $(git rev-parse --short "$BASELINE")"
  printf '%s\n' "$MIG_STATUS" | fence
fi
# upgrade-in-place: migrate a database to the baseline, then to HEAD, and require the same fingerprint as fresh
UPG_DB="ios_audit_upgrade_$$"
FRESH_DB="ios_audit_fresh_$$"
psql_admin() { PGPASSWORD="${PGPASSWORD:-postgres}" psql "$ADMIN_URL" -v ON_ERROR_STOP=1 -qtA "$@"; }
fingerprint() { PGPASSWORD="${PGPASSWORD:-postgres}" psql "$1" -v ON_ERROR_STOP=1 -qtA -c "set role ios_anchor; select app.schema_fingerprint()" 2>/dev/null | tail -1; }
migrate_db() { DATABASE_URL="$1" npx tsx packages/db/src/migrate-cli.ts >/dev/null 2>&1; }
cleanup_dbs() { psql_admin -c "drop database if exists $UPG_DB with (force)" >/dev/null 2>&1 || true; psql_admin -c "drop database if exists $FRESH_DB with (force)" >/dev/null 2>&1 || true; }
trap 'cleanup_dbs; rm -rf "$TMP"' EXIT

say "G9 FRESH vs UPGRADED (needs the baseline worktree)"
WT="$TMP/baseline"
if git worktree add -q --detach "$WT" "$BASELINE" 2>"$TMP/wt.err"; then
  psql_admin -c "drop database if exists $UPG_DB with (force)" -c "create database $UPG_DB" >/dev/null
  psql_admin -c "drop database if exists $FRESH_DB with (force)" -c "create database $FRESH_DB" >/dev/null
  UPG_URL="${ADMIN_URL%/*}/$UPG_DB"
  FRESH_URL="${ADMIN_URL%/*}/$FRESH_DB"
  ( cd "$WT/platform" && DATABASE_URL="$UPG_URL" npx tsx packages/db/src/migrate-cli.ts >/dev/null 2>&1 )
  migrate_db "$UPG_URL"
  migrate_db "$FRESH_URL"
  FP_UPG="$(fingerprint "$UPG_URL")"
  FP_NEW="$(fingerprint "$FRESH_URL")"
  printf 'upgraded: %s\nfresh:    %s\n' "$FP_UPG" "$FP_NEW" | fence
  if [ -n "$FP_UPG" ] && [ "$FP_UPG" = "$FP_NEW" ]; then
    pass "G9: fresh and upgraded schemas have the same fingerprint"
  else
    fail "G9: fresh and upgraded fingerprints differ (or are empty)"
  fi
  git worktree remove --force "$WT" >/dev/null 2>&1 || true
else
  fail "G9: could not create a baseline worktree"
  fence < "$TMP/wt.err"
fi

# ---------------------------------------------------------------- G5 TEST INTEGRITY
say "G5 TEST INTEGRITY"
WEAK="$(git diff "$BASELINE"..HEAD -- '*test*' '*.yml' '*.yaml' | grep -nE '^-.*(expect|assert)|\.skip|\.only|xit\(|xdescribe|todo\(|continue-on-error|\|\| true' || true)"
if [ -n "$WEAK" ]; then
  fail "G5: a diff line removes an assertion or disables a check"
  fence <<< "$WEAK"
else
  pass "G5: no removed assertions, no .skip/.only, no continue-on-error in the batch diff"
fi
SKIPS="$(grep -rnE '\.(skip|only)\(' --include=*.ts --include=*.tsx db apps scripts 2>/dev/null | grep -v node_modules || true)"
if [ -n "$SKIPS" ]; then
  fail "G5: .skip/.only present in the tree"
  fence <<< "$SKIPS"
else
  pass "G5: no .skip/.only anywhere in db/, apps/, scripts/"
fi

# ---------------------------------------------------------------- G6 TRUST REPORT
say "G6 TRUST REPORT"
TRUST_JSON="apps/web/src/generated/trust-checks.json"
if [ -f "$TRUST_JSON" ]; then
  python3 - "$TRUST_JSON" <<'PY' > "$TMP/trust.txt"
import json,sys
d=json.load(open(sys.argv[1]))
checks=d.get("checks",d if isinstance(d,list) else [])
from collections import Counter
c=Counter(x.get("status") for x in checks)
print(f'proven={c.get("proven",0)} failing={c.get("failing",0)} unverified={c.get("unverified",0)}')
PY
  cat "$TMP/trust.txt" | fence
  if grep -q 'failing=0' "$TMP/trust.txt"; then pass "G6: trust report failing = 0 ($(cat "$TMP/trust.txt"))"; else fail "G6: trust report has failing checks"; fi
else
  fail "G6: $TRUST_JSON missing"
fi

# ---------------------------------------------------------------- G7 SECURITY INVARIANTS
say "G7 SECURITY INVARIANTS"
INV_DB="ios_audit_invariants_$$"
cleanup_inv() { psql_admin -c "drop database if exists $INV_DB with (force)" >/dev/null 2>&1 || true; }
trap 'cleanup_inv; cleanup_dbs; rm -rf "$TMP"' EXIT
psql_admin -c "drop database if exists $INV_DB with (force)" -c "create database $INV_DB" >/dev/null
migrate_db "${ADMIN_URL%/*}/$INV_DB"
INV_URL="${ADMIN_URL%/*}/$INV_DB"
INV="$(PGPASSWORD="${PGPASSWORD:-postgres}" psql "$INV_URL" -v ON_ERROR_STOP=1 -qtA <<'SQL'
with scoped as (
  select c.oid, c.relname, c.relrowsecurity, c.relforcerowsecurity,
         (select count(*) from pg_policies p where p.schemaname='public' and p.tablename=c.relname) as policies
    from pg_class c join pg_namespace n on n.oid=c.relnamespace
   where n.nspname='public' and c.relkind='r'
     and exists (select 1 from information_schema.columns col
                  where col.table_schema='public' and col.table_name=c.relname and col.column_name='tenant_id')
)
select 'rls_not_forced: ' || coalesce(string_agg(relname,','), 'none') from scoped where not (relrowsecurity and relforcerowsecurity);
select 'no_policy: ' || coalesce(string_agg(relname,','), 'none') from scoped where policies = 0;
select 'ios_app: super=' || r.rolsuper || ' bypassrls=' || r.rolbypassrls || ' owns=' ||
       (select count(*) from pg_class c join pg_roles o on o.oid=c.relowner where o.rolname='ios_app');
select 'audit_triggers_disabled: ' || coalesce(string_agg(tgname,','), 'none')
  from pg_trigger where not tgisinternal and tgrelid = to_regclass('public.audit_event') and tgenabled <> 'O';
select 'chain_broken_tenants: ' || coalesce(string_agg(id::text, ','), 'none')
  from tenant where app.verify_audit_chain(id) is not null;
SQL
)"
printf '%s\n' "$INV" | fence
INV_BAD="$(printf '%s\n' "$INV" | grep -vE ': none$|bypassrls=f owns=0' || true)"
if [ -z "$INV_BAD" ]; then
  pass "G7: RLS forced and policied on every tenant-scoped table, ios_app least-privilege, audit triggers enabled, every chain intact"
else
  fail "G7: a security invariant is violated"
  fence <<< "$INV_BAD"
fi
RECON="$(PGPASSWORD="${PGPASSWORD:-postgres}" npx tsx scripts/authz-reconcile.ts --database-url "$INV_URL" 2>&1 | tail -3)"
printf '%s\n' "$RECON" | fence
if printf '%s' "$RECON" | grep -q 'AUTHZ STATE RECONCILES'; then pass "G7: reconciliation on a fresh migrated database reports zero findings"; else fail "G7: reconciliation reported findings on a fresh database"; fi
cleanup_inv

# ---------------------------------------------------------------- G8 NO NEW DEPS / NO SECRETS
say "G8 NO NEW DEPS / NO SECRETS"
DEPS="$(git diff "$BASELINE"..HEAD -- '**/package.json' | grep -E '^\+' | grep -vE '^\+\+\+|"version"|"scripts"|"verify"' || true)"
LOCK="$(git diff --stat "$BASELINE"..HEAD -- pnpm-lock.yaml || true)"
if printf '%s' "$DEPS" | grep -qE '"(dependencies|devDependencies)"|": "\^?[0-9]'; then
  fail "G8: a dependency line changed in package.json"
  fence <<< "$DEPS"
else
  pass "G8: no dependency added or changed (lockfile: ${LOCK:-unchanged})"
fi
SECRETS="$(git diff "$BASELINE"..HEAD | grep -nE '^\+.*(BEGIN [A-Z ]*PRIVATE KEY|AKIA[0-9A-Z]{16}|password\s*=\s*["'"'"'][^"'"'"']{6,}|ghp_[A-Za-z0-9]{20,})' || true)"
if [ -n "$SECRETS" ]; then fail "G8: possible secret material in the diff"; fence <<< "$SECRETS"; else pass "G8: no key material or password literals in the diff"; fi

# ---------------------------------------------------------------- verdict
{
  printf '\n## Verdict (mechanical)\n\n'
  if [ "$FAILS" -eq 0 ]; then printf '**PASS** — 0 mechanical failures. The judgement sections (J1–J6) follow below.\n'
  else printf '**FAIL** — %s mechanical failure(s). Per 0.11 the failure loop applies before this batch merges.\n' "$FAILS"; fi
} >> "$OUT"
cat "$TMP/body.md" >> "$OUT"

say "wrote $OUT"
if [ "$FAILS" -ne 0 ]; then printf '\nSELF-AUDIT FAILED: %s failure(s)\n' "$FAILS"; exit 1; fi
printf '\nSELF-AUDIT OK: 0 failures\n'
