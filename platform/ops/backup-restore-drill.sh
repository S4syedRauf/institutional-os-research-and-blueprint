#!/usr/bin/env bash
# ops/backup-restore-drill.sh — prove a dump restores into a fresh database and is still trustworthy (T-1.3).
#
# STORAGE-AGNOSTIC ON PURPOSE. It takes a dump (or a source database to dump) and never knows where a dump
# came from, so the same script drills the synthetic CI dump today and a real off-host backup later.
#
#   ops/backup-restore-drill.sh --source-url URL --admin-url URL --app-password PW [options]
#   ops/backup-restore-drill.sh --dump-in FILE --source-url URL --admin-url URL
#   ops/backup-restore-drill.sh --source-url URL --dump-only FILE      # just produce a dump
#
# What it does, in order:
#   1. dump as a superuser/BYPASSRLS role (all 8 tables are FORCE ROW LEVEL SECURITY: a dump as the table
#      owner would be filtered or refused, and a filtered dump is the quiet way to lose data),
#   2. record a manifest at dump time (counts, per-table content digests, chain heads, ledger) and verify
#      the dump's sha256 against it BEFORE restoring (a truncated or swapped dump is caught here),
#   3. create a FRESH scratch database and assert it is empty (a restore into a populated database can
#      "pass" while proving nothing),
#   3. create the three cluster-global roles if they are missing, with the same attributes (pg_dump does not
#      carry roles; ownership is part of the security model, so no --no-owner),
#   4. pg_restore with --exit-on-error (no --disable-triggers: the audit chain must survive a restore),
#   5. (optional) check the restored ledger against the audit anchor store (--anchor-store/--anchor-keys)
#   6. run scripts/restore-drill-check.ts: counts vs a manifest taken at dump time, RLS forced, policy
#      counts, audit triggers, least privilege for ios_app, verify_audit_chain per tenant, then one new
#      audit event and verify again,
#   6. drop the scratch database (always) and print the result.
#
# Exit codes: 0 pass, 3 a check failed, 4 the restore failed, 2 bad usage, 5 the scratch database was not empty.
set -uo pipefail

SOURCE_URL=""; ADMIN_URL=""; APP_URL=""; APP_PASSWORD=""; DUMP_IN=""; DUMP_ONLY=""; MANIFEST_IN=""; RESULT="drill-result.json"; KEEP=0; ANCHOR_STORE=""; ANCHOR_KEYS=""
CMD_TIMEOUT="${DRILL_CMD_TIMEOUT:-600}"
dump_ms=0; restore_ms=0; cleanup_manifest=""; cleanup_ref_dump=""

usage() { sed -n '2,30p' "$0" | sed 's/^# \{0,1\}//'; }

while [ $# -gt 0 ]; do
  case "$1" in
    --source-url) SOURCE_URL="${2:-}"; shift 2 ;;
    --admin-url) ADMIN_URL="${2:-}"; shift 2 ;;
    --app-url) APP_URL="${2:-}"; shift 2 ;;
    --app-password) APP_PASSWORD="${2:-}"; shift 2 ;;
    --dump-in) DUMP_IN="${2:-}"; shift 2 ;;
    --manifest-in) MANIFEST_IN="${2:-}"; shift 2 ;;
    --anchor-store) ANCHOR_STORE="${2:-}"; shift 2 ;;
    --anchor-keys) ANCHOR_KEYS="${2:-}"; shift 2 ;;
    --dump-only) DUMP_ONLY="${2:-}"; shift 2 ;;
    --result) RESULT="${2:-}"; shift 2 ;;
    --keep) KEEP=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "DRILL FAILED [bad_usage]: unknown argument $1" >&2; usage >&2; exit 2 ;;
  esac
done

die() { echo "DRILL FAILED [$1]: ${2:-}" ; exit "${3:-3}"; }
log() { echo "drill: $*"; }

[ -n "$SOURCE_URL" ] || { usage; die bad_usage "--source-url is required" 2; }

# --- postgres client: the client major version MUST match the server (pg_dump refuses a newer server) ------
if command -v psql >/dev/null 2>&1; then
  server_major=$(timeout 60 psql "$SOURCE_URL" -v ON_ERROR_STOP=1 -tAc "show server_version_num" 2>/dev/null | cut -c1-2)
else
  server_major=$(timeout 120 docker run --rm --network host postgres:17 psql "$SOURCE_URL" -v ON_ERROR_STOP=1 -tAc "show server_version_num" 2>/dev/null | cut -c1-2)
fi
[ -n "$server_major" ] || die bad_usage "could not reach the source database to read its version" 2
client_major=$(pg_dump --version 2>/dev/null | sed -n 's/.* \([0-9][0-9]*\)\..*/\1/p')
CLIENT_MODE="${DRILL_PG_CLIENT:-auto}"
if [ "$CLIENT_MODE" = auto ]; then
  if [ -n "$client_major" ] && [ "$client_major" = "$server_major" ]; then CLIENT_MODE=local; else CLIENT_MODE=docker; fi
fi
if [ "$CLIENT_MODE" = docker ] && ! command -v docker >/dev/null 2>&1; then
  die bad_usage "pg_dump major $client_major does not match server $server_major and docker is unavailable"
fi
log "postgres client: $CLIENT_MODE (server $server_major, local pg_dump ${client_major:-none})"

# Run a postgres client command, bounded (a hung client must fail the drill, not the job).
run_client() {
  if [ "$CLIENT_MODE" = docker ]; then timeout "$CMD_TIMEOUT" docker run --rm --network host -i postgres:17 "$@"; else timeout "$CMD_TIMEOUT" "$@"; fi
}
sql() { run_client psql "$1" -v ON_ERROR_STOP=1 -tAc "$2"; }

# Resolve before the first timing sample. Each caller checks failure (this script does not use set -e).
tsx_bin="node_modules/.bin/tsx"
[ -x "$tsx_bin" ] || tsx_bin="pnpm exec tsx"
clock() { timeout "$CMD_TIMEOUT" $tsx_bin scripts/monotonic-clock.ts "$@"; }
# These same-host monotonic intervals include end-helper startup, not pure postgres syscall latency.

# --- 1. produce the dump (unless one was handed to us) ----------------------------------------------------
started_ns=$(clock now) || die invalid_monotonic_time "could not capture drill start" 3
scratch_db="ios_drill_$(date +%s)_$$"
tmp_dump=""
cleanup() {
  if [ "$KEEP" -eq 0 ] && [ -n "$tmp_dump" ] && [ -f "$tmp_dump" ]; then rm -f "$tmp_dump"; fi
  if [ "$KEEP" -eq 0 ] && [ -n "${cleanup_manifest:-}" ] && [ -f "$cleanup_manifest" ]; then rm -f "$cleanup_manifest"; fi
  if [ "$KEEP" -eq 0 ] && [ -n "${cleanup_ref_dump:-}" ] && [ -f "$cleanup_ref_dump" ]; then rm -f "$cleanup_ref_dump"; fi
  sql "$ADMIN_URL" "drop database if exists $scratch_db with (force)" >/dev/null 2>&1 || true
}
trap cleanup EXIT

if [ -n "$DUMP_ONLY" ]; then
  log "dumping $SOURCE_URL -> $DUMP_ONLY"
  run_client pg_dump --format=custom "$SOURCE_URL" > "$DUMP_ONLY" || die dump_failed "pg_dump exited non-zero"
  log "dump size: $(wc -c < "$DUMP_ONLY") bytes"
  exit 0
fi

if [ -n "$DUMP_IN" ]; then
  [ -f "$DUMP_IN" ] || die bad_usage "no such dump: $DUMP_IN" 2
  dump="$DUMP_IN"
  log "using the supplied dump: $dump ($(wc -c < "$dump") bytes)"
else
  tmp_dump="$(mktemp -t ios-drill-XXXXXX.dump)"
  dump="$tmp_dump"
  log "dumping $SOURCE_URL (as the role in that URL: must be superuser or BYPASSRLS)"
  dump_start=$(clock now) || die invalid_monotonic_time "could not capture dump start" 3
  run_client pg_dump --format=custom "$SOURCE_URL" > "$dump" || die dump_failed "pg_dump exited non-zero"
  dump_ms=$(clock elapsed-ms "$dump_start") || die invalid_monotonic_time "could not measure dump" 3
  log "dump size: $(wc -c < "$dump") bytes in ${dump_ms} ms"
fi
dump_bytes=$(wc -c < "$dump")
dump_sha=$(sha256sum "$dump" | cut -d' ' -f1)

# --- 1b. the manifest: what the dump is supposed to contain ----------------------------------------------
manifest=""
if [ -n "$MANIFEST_IN" ]; then
  [ -f "$MANIFEST_IN" ] || die bad_usage "no such manifest: $MANIFEST_IN" 2
  manifest="$MANIFEST_IN"
  log "using the supplied manifest: $manifest"
else
  # The manifest must describe the SOURCE, and its dump hash must be the hash of a dump this run produced.
  # Hashing the file under test would make the check vacuous: a tampered file would agree with itself.
  ref_dump="$dump"
  if [ -n "$DUMP_IN" ]; then
    ref_dump="$(mktemp -t ios-drill-reference-XXXXXX.dump)"
    cleanup_ref_dump="$ref_dump"
    log "reference dump of the source, to compare the supplied file against"
    run_client pg_dump --format=custom "$SOURCE_URL" > "$ref_dump" || die dump_failed "pg_dump exited non-zero"
  fi
  manifest="$(mktemp -t ios-drill-manifest-XXXXXX.json)"
  cleanup_manifest="$manifest"
  $tsx_bin scripts/restore-drill-check.ts --manifest-out "$manifest" \
    --source-url "$SOURCE_URL" --dump "$ref_dump" || die manifest_failed "could not record the manifest"
fi

# Verify the dump BEFORE restoring it: a dump that is not the file the manifest describes never gets
# restored, so a truncated or swapped file cannot reach the database at all.
if ! $tsx_bin scripts/restore-drill-check.ts --verify-dump --manifest "$manifest" --dump "$dump"; then
  die dump_sha256_mismatch "the dump does not match the manifest (sha256)" 3
fi

# --- 2. a fresh scratch database, asserted empty ----------------------------------------------------------
[ -n "$ADMIN_URL" ] || die bad_usage "--admin-url is required (a superuser connection used to create the scratch database)" 2
log "creating scratch database $scratch_db"
sql "$ADMIN_URL" "create database $scratch_db" >/dev/null || die scratch_create_failed "could not create $scratch_db"
scratch_url="${ADMIN_URL%/*}/$scratch_db"
empty=$(sql "$ADMIN_URL" "select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r'")
[ "$empty" = "0" ] || die scratch_not_empty "scratch database already had $empty tables" 5
log "scratch database is empty (0 tables)"

# --- 3. cluster-global roles: pg_dump does not carry them, ownership is part of the model ----------------
sql "$ADMIN_URL" "
do \$\$
begin
  if not exists (select 1 from pg_roles where rolname = 'ios_owner') then create role ios_owner nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'ios_definer') then create role ios_definer nologin bypassrls; end if;
  if not exists (select 1 from pg_roles where rolname = 'ios_app') then
    create role ios_app login nobypassrls nosuperuser nocreatedb nocreaterole;
  end if;
  -- ios_anchor (migration 0008): the audit anchor's read surface. NOLOGIN, and the restore must carry its
  -- grants, so the role has to exist before pg_restore runs.
  if not exists (select 1 from pg_roles where rolname = 'ios_anchor') then
    create role ios_anchor nologin nobypassrls nosuperuser nocreatedb nocreaterole;
  end if;
end
\$\$;" >/dev/null || die roles_failed "could not create the ios_* roles"

# --- 4. restore (no --no-owner, no --disable-triggers) ---------------------------------------------------
log "restoring into $scratch_db"
restore_start=$(clock now) || die invalid_monotonic_time "could not capture restore start" 3
restore_err=$(mktemp -t ios-drill-restore-XXXXXX.log)
if ! run_client pg_restore --dbname="$scratch_url" --exit-on-error --single-transaction < "$dump" 2>"$restore_err"; then
  echo "--- pg_restore stderr (first 20 lines) ---"
  head -20 "$restore_err"
  rm -f "$restore_err"
  die restore_failed "pg_restore could not restore the dump" 4
fi
rm -f "$restore_err"
restore_ms=$(clock elapsed-ms "$restore_start") || die invalid_monotonic_time "could not measure restore" 3
log "restore completed in ${restore_ms} ms"

# --- 5. checks -------------------------------------------------------------------------------------------
# The scratch database name is generated here, so the app URL is derived: either a --app-url template
# containing {db}, or built from --app-password. The probe must connect AS ios_app: that is the role whose
# least privilege and ability to append to the restored ledger we are proving.
# The restored database must be one you could actually run the API against: the migration ledger has to be
# complete, which is the same test /health/ready makes. Judge that BEFORE running any migration — the migrate
# CLI would happily CREATE the schema in an empty restore and turn a failed drill into a passing one.
log "readiness of the restored database (before any migration is applied)"
$tsx_bin scripts/restore-drill-check.ts --readiness-only --manifest "$manifest" --dump "$dump" --scratch-url "$scratch_url" \
  || die readiness_failed "the restored database is not ready (migration ledger incomplete)"

# ... and then the migrate CLI must be a no-op on it.
log "migrate CLI against the restored database (expect 'up to date')"
migrate_out=$(DATABASE_URL="$scratch_url" timeout "$CMD_TIMEOUT" $tsx_bin packages/db/src/migrate-cli.ts 2>&1) || {
  printf '%s\n' "$migrate_out"
  die migrations_failed "the migrate CLI could not run against the restored database"
}
printf '%s\n' "$migrate_out" | tail -2
printf '%s\n' "$migrate_out" | grep -q "up to date" || die migrations_not_up_to_date "the restored database is not up to date"

app_url=""
if [ -n "$APP_URL" ]; then
  app_url="${APP_URL//\{db\}/$scratch_db}"
elif [ -n "$APP_PASSWORD" ]; then
  hostport=$(printf '%s' "$ADMIN_URL" | sed -E 's#^[a-zA-Z]+://([^@]*@)?([^/]+)/.*#\2#')
  app_url="postgres://ios_app:${APP_PASSWORD}@${hostport}/${scratch_db}"
fi
[ -n "$app_url" ] && log "app role connection: ios_app @ $scratch_db"
check_args=(--scratch-url "$scratch_url" --dump "$dump" --manifest "$manifest"
            --started-ns "$started_ns" --dump-ms "$dump_ms" --restore-ms "$restore_ms" --result "$RESULT")
[ -n "$app_url" ] && check_args+=(--app-url "$app_url")
# The restore must also agree with the audit anchor (ADR-0012). A dump taken before the last anchor restores
# a shorter chain — the shape of a truncation — so the drill reports it and the operator must acknowledge it.
if [ -n "$ANCHOR_STORE" ] && [ -n "$ANCHOR_KEYS" ]; then
  check_args+=(--anchor-store "$ANCHOR_STORE" --anchor-keys "$ANCHOR_KEYS")
fi

if ! $tsx_bin scripts/restore-drill-check.ts "${check_args[@]}"; then
  die check_failed "the restored database did not pass the checks (see above and $RESULT)"
fi

log "PASS. result written to $RESULT"
