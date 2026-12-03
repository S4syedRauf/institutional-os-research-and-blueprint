/**
 * scripts/restore-drill-check.ts — the assertions half of the restore drill (T-1.3), called by
 * ops/backup-restore-drill.sh. Split out so one implementation serves the shell drill, the Vitest drill
 * test and the scheduled workflow.
 *
 * Three modes:
 *   --manifest-out FILE    record what the source database contained at dump time (counts, per-table
 *                          content digests, RLS flags, policy counts, triggers, tenant chain heads,
 *                          migration ledger) together with the dump's sha256
 *   --verify-dump          check a dump file against its manifest BEFORE restoring it
 *   --readiness-only       judge a restored database against the shipped migrations, BEFORE running the
 *                          migrate CLI: an empty or stale restore must never be "repaired" into a pass
 *   (default)              compare a restored database against the manifest, then prove it still works
 *
 * Elapsed contract: --started-ns is an unsigned decimal same-host monotonic endpoint; absent means
 * checker-only time sampled on entry. Legacy --started-ms is rejected, never reinterpreted as monotonic.
 * --dump-ms and --restore-ms are finite nonnegative decimal durations, including fractional milliseconds.
 * UTC timestamps and probe identity remain wall-clock values, separate from elapsed measurements.
 *
 * A restore is only a restore if the SECURITY came back with the data:
 *   1. every table exists with the same row count AND the same content digest (counts alone miss an edit
 *      that keeps the row count, which is exactly what a quiet corruption looks like),
 *   2. row-level security is ENABLED and FORCED on all 8 tenant tables,
 *   3. every policy is still there (same count per table),
 *   4. the three audit triggers are still there (no --disable-triggers anywhere),
 *   5. the restored database is READY: its migration ledger matches every migration this build ships,
 *      with matching checksums — the same test /health/ready makes,
 *   6. ios_app still cannot bypass RLS and owns nothing (the real assertLeastPrivilege),
 *   7. app.verify_audit_chain() returns null for every tenant — the chain survived the dump,
 *   8. one new audit event, inserted as ios_app, continues the chain (seq + 1) and verifies again.
 *
 * Exit 0 = every check held. Exit 3 = a check failed (DRILL CHECK FAILED [reason]).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import pg from 'pg';
import { assertLeastPrivilege, loadMigrationFiles } from '../packages/db/src/index.js';
import { captureRestoreProbe } from './restore-probe-diagnostics.js';
import { monotonicNowNs, elapsedMilliseconds, parseMonotonicNs, parseDurationMs } from './monotonic-clock.js';

/** The eight tables that carry tenant data and must come back with RLS forced. */
export const TENANT_TABLES = ['tenant', 'org_unit', 'tenant_idp', 'person', 'account', 'role_grant', 'relationship', 'audit_event'] as const;
export const AUDIT_TRIGGERS = ['audit_event_chain', 'audit_event_no_update', 'audit_event_no_truncate'] as const;

export interface TableShape { count: number; digest: string; rls: boolean; forceRls: boolean; policies: number }
export interface Manifest {
  version: 1;
  createdAt: string;
  dump: { bytes: number; sha256: string };
  tables: Record<string, TableShape>;
  triggers: string[];
  tenants: string[];
  chain: Record<string, { brokenAt: number | null; maxSeq: number }>;
  migrations: Record<string, string | null>;
}
export interface DrillResult {
  ok: boolean;
  checkedAt: string;
  durationMs: number;
  timings: { dumpMs: number; restoreMs: number; digestMs: number; chainVerifyMs: number; totalMs: number };
  dump: { bytes: number; sha256: string };
  manifestSha256: string;
  scratchDatabase: string;
  readiness: { ok: boolean; schema: string; problems: string[] };
  tables: Record<string, number>;
  contentDigests: Record<string, string>;
  rlsForced: Record<string, boolean>;
  policies: Record<string, number>;
  auditTriggers: string[];
  chain: Record<string, { verified: boolean; brokenAt: number | null }>;
  newAuditEvent?: { tenantId: string; seq: number; verified: boolean };
  failures: string[];
  /** Present only when the drill was given an anchor store (--anchor-store/--anchor-keys). */
  anchor?: { checked: boolean; ok: boolean; failures: string[]; ms: number };
  /**
   * T-1.5: the restored tables must equal the state the restored ledger implies. A backup that captured a
   * row without its event, or an event whose row did not come back, is not a faithful backup even when the
   * counts and digests agree with the dump — the ledger is the record, and the restore has to reproduce it.
   */
  authz?: {
    checked: boolean;
    ok: boolean;
    digestVersion: number;
    schemaFingerprint: string;
    tenants: { tenantId: string; headSeq: number; rows: number; status: string; diffs: number; unattributed: number }[];
    failures: string[];
    ms: number;
  };
}

const arg = (name: string): string | undefined => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
};
const flag = (name: string): boolean => process.argv.includes(`--${name}`);
const required = (name: string): string => {
  const v = arg(name);
  if (!v) {
    console.error(`restore-drill-check: --${name} is required`);
    process.exit(2);
  }
  return v;
};
const sha256File = (path: string): string => createHash('sha256').update(readFileSync(path)).digest('hex');

async function connect(url: string): Promise<pg.Client> {
  const c = new pg.Client({ connectionString: url, connectionTimeoutMillis: 10_000 });
  await c.connect();
  await c.query("set statement_timeout = '600s'");
  return c;
}

const quote = (ident: string): string => `"${ident.replace(/"/g, '""')}"`;

/**
 * Content digest per table: sha256 over the per-row sha256 of each row's text form, SORTED, so the digest is
 * independent of physical row order (a restore does not preserve it) but changes if any value in any row
 * changes. sha256 rather than md5: this is tamper evidence, not just corruption detection, and pgcrypto is
 * already installed (review, T-1.4 close-out).
 */
const DIGEST_SQL = (table: string): string =>
  `select count(*)::text as n, coalesce(encode(digest(string_agg(h, '' order by h), 'sha256'), 'hex'), '') as d
     from (select encode(digest(t.*::text, 'sha256'), 'hex') as h from public.${quote(table)} t) s`;

/** Everything the drill compares, read from one database. */
export async function readManifest(url: string, dump: { bytes: number; sha256: string }, migrationsDir: string): Promise<{ manifest: Manifest; digestMs: number; chainVerifyMs: number }> {
  const c = await connect(url);
  try {
    const shape = await c.query<{ relname: string; relrowsecurity: boolean; relforcerowsecurity: boolean }>(
      `select c.relname, c.relrowsecurity, c.relforcerowsecurity
         from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind = 'r' order by c.relname`);
    const policy = await c.query<{ tablename: string; n: string }>(
      `select tablename, count(*)::text as n from pg_policies where schemaname = 'public' group by tablename`);
    const policyBy = new Map(policy.rows.map((r) => [r.tablename, Number(r.n)]));
    const tables: Record<string, TableShape> = {};
    const digestStart = monotonicNowNs();
    for (const r of shape.rows) {
      const { rows } = await c.query<{ n: string; d: string }>(DIGEST_SQL(r.relname));
      tables[r.relname] = {
        count: Number(rows[0]?.n ?? '0'),
        digest: rows[0]?.d ?? '',
        rls: r.relrowsecurity,
        forceRls: r.relforcerowsecurity,
        policies: policyBy.get(r.relname) ?? 0,
      };
    }
    const digestMs = elapsedMilliseconds(digestStart);

    // to_regclass, not ::regclass: a dump with no schema at all must be reported as missing tables, not
    // crash the checker with "relation does not exist" (an empty dump is one of the failing proofs).
    const trig = await c.query<{ tgname: string }>(
      `select tgname from pg_trigger
        where not tgisinternal and tgrelid = to_regclass('public.audit_event')
        order by tgname`);
    const hasTenant = await c.query<{ t: string | null }>("select to_regclass('public.tenant')::text as t");
    const tenants = hasTenant.rows[0]?.t
      ? await c.query<{ id: string }>('select id::text from tenant order by id')
      : { rows: [] as { id: string }[] };

    const chainStart = monotonicNowNs();
    const chain: Manifest['chain'] = {};
    for (const t of tenants.rows) {
      const { rows } = await c.query<{ broken: string | null; max: string | null }>(
        'select app.verify_audit_chain($1)::text as broken, (select max(seq)::text from audit_event where tenant_id = $1) as max', [t.id]);
      chain[t.id] = { brokenAt: rows[0]?.broken ? Number(rows[0].broken) : null, maxSeq: Number(rows[0]?.max ?? '0') };
    }
    const chainVerifyMs = elapsedMilliseconds(chainStart);

    const hasLedger = await c.query<{ t: string | null }>("select to_regclass('public.schema_migrations')::text as t");
    const ledger = hasLedger.rows[0]?.t
      ? await c.query<{ name: string; checksum: string | null }>('select name, checksum from schema_migrations')
      : { rows: [] as { name: string; checksum: string | null }[] };

    const manifest: Manifest = {
      version: 1,
      createdAt: new Date().toISOString(),
      dump,
      tables,
      triggers: trig.rows.map((r) => r.tgname),
      tenants: tenants.rows.map((r) => r.id),
      chain,
      migrations: Object.fromEntries(ledger.rows.map((r) => [r.name, r.checksum])),
    };
    void migrationsDir; // the ledger is recorded here; readiness is judged against the shipped files below
    return { manifest, digestMs, chainVerifyMs };
  } finally {
    await c.end();
  }
}

/** Compare a restored database against the manifest. Returns the failures (empty = pass). */
export function compare(m: Manifest, restored: Manifest): string[] {
  const failures: string[] = [];
  for (const [name, s] of Object.entries(m.tables)) {
    const r = restored.tables[name];
    if (!r) { failures.push(`table_missing:${name}`); continue; }
    if (s.count === 0) failures.push(`table_empty_at_source:${name}`);
    if (r.count !== s.count) failures.push(`count_mismatch:${name}:source=${s.count}:restored=${r.count}`);
    if (r.digest !== s.digest) failures.push(`content_digest:${name}`);
    if (s.rls !== r.rls) failures.push(`rls_changed:${name}`);
    if (s.forceRls !== r.forceRls) failures.push(`rls_force_changed:${name}`);
    if (s.policies !== r.policies) failures.push(`policy_count_changed:${name}:source=${s.policies}:restored=${r.policies}`);
  }
  for (const t of TENANT_TABLES) {
    const r = restored.tables[t];
    if (!r) { failures.push(`table_missing:${t}`); continue; }
    if (!r.rls || !r.forceRls) failures.push(`rls_not_forced:${t}`);
    if (r.policies < 1) failures.push(`no_policies:${t}`);
  }
  for (const trig of AUDIT_TRIGGERS) if (!restored.triggers.includes(trig)) failures.push(`audit_trigger_missing:${trig}`);
  for (const t of m.tenants) {
    const r = restored.chain[t];
    if (!r) { failures.push(`tenant_missing:${t}`); continue; }
    if (r.brokenAt !== null) failures.push(`audit_chain_broken:${t}:${r.brokenAt}`);
    if (r.maxSeq !== m.chain[t]?.maxSeq) failures.push(`audit_seq_mismatch:${t}:source=${m.chain[t]?.maxSeq}:restored=${r.maxSeq}`);
  }
  return failures;
}

/**
 * The same test /health/ready makes, applied to the restored database: every migration this build ships is
 * in the ledger with the checksum the file has. A restore that comes back "ready" is a restore you can
 * actually run the API against; one that does not is a database you would only discover is broken in prod.
 */
export function checkReadiness(m: Manifest, shipped: { name: string; checksum: string }[]): { ok: boolean; schema: string; problems: string[] } {
  const problems: string[] = [];
  const pending = shipped.filter((s) => !(s.name in m.migrations)).map((s) => s.name);
  const mismatch = shipped.filter((s) => s.name in m.migrations && m.migrations[s.name] !== s.checksum).map((s) => s.name);
  if (pending.length) problems.push(`migrations_pending:${pending.join(',')}`);
  if (mismatch.length) problems.push(`migrations_mismatch:${mismatch.join(',')}`);
  return { ok: problems.length === 0, schema: shipped.at(-1)?.name ?? '', problems };
}

/**
 * Insert one audit event as the API role and prove the chain continues from where the restore left it.
 * This is the check that catches a restore which dropped the trigger: without it the insert would be
 * accepted with whatever hash the caller supplied.
 */
interface ProbeDiagnosticOptions {
  scratchUrl: string;
  manifestHeads: Record<string, number>;
  restoredHeads: Record<string, number>;
  directory: string;
}
export async function probeNewAuditEvent(appUrl: string, tenantId: string, accountId: string, expectedSeq: number, diagnostics?: ProbeDiagnosticOptions): Promise<{ seq: number; verified: boolean }> {
  const pool = new pg.Pool({ connectionString: appUrl, max: 1, connectionTimeoutMillis: 10_000 });
  const client = await pool.connect();
  let observer: pg.Client | undefined;
  try {
    if (diagnostics) observer = await connect(diagnostics.scratchUrl);
    await client.query('begin');
    // Transaction-local context: app.tenant_id() is what both the audit trigger and verify_audit_chain()
    // read. Verifying on the same connection is required — as ios_app the function refuses to verify a
    // tenant other than the one in context (only a superuser session may verify any tenant).
    // Both halves of the context: tenant AND actor. Without the actor the audit_read policy (actor_id =
    // app.account_id()) hides the row from the role that just wrote it, which is the correct behaviour.
    await client.query("select set_config('app.tenant_id', $1, true), set_config('app.account_id', $2, true)", [tenantId, accountId]);
    const inserted = await client.query<{ seq: string; id: string; tenant_id: string; actor_id: string | null }>(
      `insert into audit_event (tenant_id, seq, occurred_at, action, object_type, object_id, detail, hash)
       values (app.tenant_id(), 0, now(), 'drill.restore_probe', 'restore_drill', $1, '{}'::jsonb, '\\x')
       returning seq::text, id::text, tenant_id::text, actor_id::text`,
      [`probe-${Date.now()}`]);
    const { rows } = await client.query<{ seq: string; tenant: string }>(
      'select seq::text, tenant_id::text as tenant from audit_event where tenant_id = $1 order by audit_event.seq desc limit 1', [tenantId]);
    const seq = Number(rows[0]?.seq ?? '0');
    const landedIn = rows[0]?.tenant ?? '(no row visible to the app role)';
    const { rows: v } = await client.query<{ broken: string | null }>('select app.verify_audit_chain($1)::text as broken', [tenantId]);
    if (diagnostics && observer) {
      const returned = inserted.rows[0];
      if (!returned) throw new Error('diagnostic INSERT RETURNING did not return its row');
      const capture = await captureRestoreProbe(client, observer, {
        tenantId, manifestHeads: diagnostics.manifestHeads, restoredHeads: diagnostics.restoredHeads,
        expectedSeq, returned, existingVisibleLatest: { seq: rows[0]?.seq, tenant: rows[0]?.tenant },
      });
      mkdirSync(diagnostics.directory, { recursive: true });
      const path = join(diagnostics.directory, `${capture.scratchDatabase}-${process.pid}-probe.json`);
      writeFileSync(path, `${JSON.stringify(capture, null, 2)}\n`);
      console.log(`B0_F02_PROBE_CAPTURE ${JSON.stringify(capture)}`);
      console.log(`B0_F02_CAPTURE_FILE ${path}`);
    }
    await client.query('commit');
    const verified = v[0]?.broken === null;
    if (!verified) throw new Error(`chain broke at ${v[0]?.broken} after the probe insert`);
    if (seq !== expectedSeq + 1) {
      // A bare "probe seq 99, expected 233" cannot be acted on: report the tenant, the head the check compared
      // against and the rows that actually exist, so the next occurrence is a diagnosis instead of a mystery.
      const { rows: heads } = await client.query<{ db: string; role: string; ctx: string | null; n: string; max: string }>(
        `select current_database() as db, current_user as role, current_setting('app.tenant_id', true) as ctx,
                (select count(*)::text from audit_event where tenant_id = $1) as n,
                (select coalesce(max(seq), 0)::text from audit_event where tenant_id = $1) as max`, [tenantId]);
      const h = heads[0];
      throw new Error(`probe seq ${seq}, expected ${expectedSeq + 1}: the chain did not continue`
        + ` (db ${h?.db}, role ${h?.role}, context ${h?.ctx}, tenant ${tenantId}, the visible row's tenant ${landedIn}:`
        + ` ${h?.n} rows, max seq ${h?.max}; note the diagnostic runs after commit, so its GUC context is empty)`);
    }
    return { seq, verified };
  } finally {
    await observer?.end();
    client.release();
    await pool.end();
  }
}

/** Any real account of the tenant, used only as the actor of the probe event. */
export async function firstAccountId(url: string, tenantId: string): Promise<string | null> {
  const c = await connect(url);
  try {
    const { rows } = await c.query<{ id: string }>('select id::text from account where tenant_id = $1 order by id limit 1', [tenantId]);
    return rows[0]?.id ?? null;
  } finally {
    await c.end();
  }
}

async function main(): Promise<void> {
  const checkerStartNs = monotonicNowNs();
  if (flag('started-ms')) throw new Error('invalid_monotonic_time:--started-ms_removed_use_--started-ns');
  const startedNs = flag('started-ns') ? parseMonotonicNs(arg('started-ns') ?? '') : checkerStartNs;
  // Reject bad timing inputs before any dump/DB work; an absent duration alone means unmeasured zero.
  elapsedMilliseconds(startedNs, checkerStartNs);
  const dumpMs = flag('dump-ms') ? parseDurationMs(arg('dump-ms') ?? '') : 0;
  const restoreMs = flag('restore-ms') ? parseDurationMs(arg('restore-ms') ?? '') : 0;
  const migrationsDir = arg('migrations-dir') ?? resolve(import.meta.dirname, '../db/migrations');
  const dumpPath = required('dump');

  // --- mode 1: record the manifest -------------------------------------------------------------
  if (arg('manifest-out')) {
    const sourceUrl = required('source-url');
    const out = arg('manifest-out') as string;
    const dump = { bytes: readFileSync(dumpPath).byteLength, sha256: sha256File(dumpPath) };
    const { manifest, digestMs } = await readManifest(sourceUrl, dump, migrationsDir);
    writeFileSync(out, `${JSON.stringify(manifest, null, 2)}\n`);
    const total = Object.values(manifest.tables).reduce((n, t) => n + t.count, 0);
    console.log(`  manifest: ${Object.keys(manifest.tables).length} tables, ${total} rows, ${manifest.tenants.length} tenants, digest ${digestMs} ms -> ${out}`);
    console.log('MANIFEST OK');
    return;
  }

  const manifestPath = required('manifest');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as Manifest;

  // --- mode 2: verify the dump before touching the database ------------------------------------
  if (flag('verify-dump')) {
    const actual = sha256File(dumpPath);
    if (actual !== manifest.dump.sha256) {
      console.error(`  check failed: dump_sha256_mismatch:manifest=${manifest.dump.sha256}:file=${actual}`);
      console.error('DRILL CHECK FAILED [dump_sha256_mismatch]: the dump is not the file the manifest describes');
      process.exit(3);
    }
    console.log(`  dump sha256 matches the manifest (${actual.slice(0, 16)}…)`);
    console.log('DUMP VERIFIED');
    return;
  }

  // --- mode 2b: readiness before any migration is applied ---------------------------------------
  if (flag('readiness-only')) {
    const scratchUrl = required('scratch-url');
    const shipped = (await loadMigrationFiles(migrationsDir)).map(({ name, checksum }) => ({ name, checksum }));
    const restoredRead = await readManifest(scratchUrl, manifest.dump, migrationsDir);
    const readiness = checkReadiness(restoredRead.manifest, shipped);
    if (!readiness.ok) {
      for (const problem of readiness.problems) console.error(`  check failed: ${problem}`);
      console.error(`DRILL CHECK FAILED [${readiness.problems[0]}]: the restored database is not ready to serve`);
      process.exit(3);
    }
    console.log(`  readiness ok (${readiness.schema})`);
    console.log('READY');
    return;
  }

  // --- mode 3: compare a restored database -----------------------------------------------------
  const scratchUrl = required('scratch-url');
  const resultPath = arg('result') ?? 'drill-result.json';
  const appUrl = arg('app-url');
  const anchorStore = arg('anchor-store');
  const anchorKeys = arg('anchor-keys');
  const shipped = (await loadMigrationFiles(migrationsDir)).map(({ name, checksum }) => ({ name, checksum }));

  const restoredRead = await readManifest(scratchUrl, manifest.dump, migrationsDir);
  const restored = restoredRead.manifest;
  const failures: string[] = [...compare(manifest, restored)];
  const readiness = checkReadiness(restored, shipped);
  if (!readiness.ok) failures.push(...readiness.problems);

  const appPool = new pg.Pool({ connectionString: appUrl ?? scratchUrl, max: 1, connectionTimeoutMillis: 10_000 });
  try {
    await assertLeastPrivilege(appPool);
  } catch (e) {
    failures.push(`least_privilege:${e instanceof Error ? e.message : String(e)}`);
  } finally {
    await appPool.end();
  }

  let probe: { seq: number; verified: boolean } | undefined;
  const probeTenant = manifest.tenants[0];

  // --- reconciliation (T-1.5) ------------------------------------------------------------------
  // Runs BEFORE the probe insert: the probe writes an audit event that is not a row change, so it would
  // not break reconciliation, but a reconciliation that saw it would be judging a state nobody dumped.
  const authzStart = monotonicNowNs();
  let authz: DrillResult['authz'];
  try {
    const { reconcileAuthzState } = await import('./authz-state-lib.js');
    const r = await reconcileAuthzState({ databaseUrl: scratchUrl });
    authz = {
      checked: true,
      ok: r.ok,
      digestVersion: r.digestVersion,
      schemaFingerprint: r.schemaFingerprint,
      tenants: r.tenants.map((t) => ({ tenantId: t.tenantId, headSeq: t.headSeq, rows: t.rows, status: t.status, diffs: t.diffs.length, unattributed: t.unattributed.length })),
      failures: r.failures,
      ms: elapsedMilliseconds(authzStart),
    };
    for (const f of r.failures) failures.push(`authz_check:${f}`);
  } catch (e) {
    authz = { checked: true, ok: false, digestVersion: 0, schemaFingerprint: '', tenants: [], failures: [e instanceof Error ? e.message : String(e)], ms: elapsedMilliseconds(authzStart) };
    failures.push('authz_check_failed:the restored database could not be reconciled');
  }

  if (!appUrl) {
    failures.push('app_url_missing:the drill must prove the API role can still append to the restored ledger');
  } else if (probeTenant && failures.length === 0) {
    try {
      const actor = await firstAccountId(scratchUrl, probeTenant);
      if (!actor) throw new Error('the restored database has no account to act as');
      const diagnosticDir = process.env.IOS_RESTORE_DIAGNOSTICS_DIR;
      probe = await probeNewAuditEvent(appUrl, probeTenant, actor, restored.chain[probeTenant]?.maxSeq ?? 0,
        diagnosticDir ? { scratchUrl, directory: diagnosticDir,
          manifestHeads: Object.fromEntries(Object.entries(manifest.chain).map(([t, h]) => [t, h.maxSeq])),
          restoredHeads: Object.fromEntries(Object.entries(restored.chain).map(([t, h]) => [t, h.maxSeq])),
        } : undefined);
    } catch (e) {
      failures.push(`audit_probe_failed:${e instanceof Error ? e.message : String(e)}`);
    }
  }

  // The restore must also agree with the audit anchor. A dump taken BEFORE the last anchor restores a
  // shorter chain, which is exactly what a truncation looks like: the drill reports it, and the operator
  // acknowledges it in the store (scripts/anchor-acknowledge.ts) before the restored database takes traffic.
  let anchor: DrillResult['anchor'];
  if (anchorStore && anchorKeys) {
    const anchorStart = monotonicNowNs();
    try {
      const { verifyAnchors, LocalDirectoryPublisher } = await import('./anchor-lib.js');
      const anchors = await verifyAnchors({ databaseUrl: scratchUrl, store: new LocalDirectoryPublisher(anchorStore), publicKeysDir: anchorKeys });
      anchor = { checked: true, ok: anchors.ok, failures: anchors.failures, ms: elapsedMilliseconds(anchorStart) };
      if (!anchors.ok) failures.push(`anchor_check:${anchors.failures[0]}`);
    } catch (e) {
      anchor = { checked: true, ok: false, failures: [e instanceof Error ? e.message : String(e)], ms: elapsedMilliseconds(anchorStart) };
      failures.push('anchor_check_failed:the anchor store could not be read');
    }
  }

  // One endpoint after every check, including optional anchor verification; exclude serialization/cleanup.
  const totalMs = elapsedMilliseconds(startedNs);
  const result: DrillResult = {
    ok: failures.length === 0,
    checkedAt: new Date().toISOString(),
    durationMs: totalMs,
    timings: { dumpMs, restoreMs, digestMs: restoredRead.digestMs, chainVerifyMs: restoredRead.chainVerifyMs, totalMs },
    dump: manifest.dump,
    manifestSha256: sha256File(manifestPath),
    scratchDatabase: new URL(scratchUrl).pathname.replace(/^\//, ''),
    readiness,
    tables: Object.fromEntries(Object.entries(restored.tables).map(([k, v]) => [k, v.count])),
    contentDigests: Object.fromEntries(Object.entries(restored.tables).map(([k, v]) => [k, v.digest])),
    rlsForced: Object.fromEntries(TENANT_TABLES.map((t) => [t, restored.tables[t]?.forceRls ?? false])),
    policies: Object.fromEntries(Object.entries(restored.tables).map(([k, v]) => [k, v.policies])),
    auditTriggers: restored.triggers,
    chain: Object.fromEntries(Object.entries(restored.chain).map(([k, v]) => [k, { verified: v.brokenAt === null, brokenAt: v.brokenAt }])),
    ...(probe ? { newAuditEvent: { tenantId: probeTenant ?? '', seq: probe.seq, verified: probe.verified } } : {}),
    ...(authz ? { authz } : {}),
    ...(anchor ? { anchor } : {}),
    failures,
  };

  writeFileSync(resultPath, `${JSON.stringify(result, null, 2)}\n`);

  if (failures.length) {
    for (const f of failures) console.error(`  check failed: ${f}`);
    console.error(`DRILL CHECK FAILED [${failures[0]}]: ${failures.length} check(s) failed; details in ${resultPath}`);
    process.exit(3);
  }
  console.log(`  checks: ${Object.keys(restored.tables).length} tables with matching content digests, ${manifest.tenants.length} tenants, chain verified, readiness ok (${readiness.schema}), authz reconciled in ${authz?.ms ?? 0} ms, probe seq ${probe?.seq ?? '-'}, ${result.durationMs} ms, dump ${manifest.dump.bytes} bytes`);
  console.log('DRILL CHECK OK');
}

const invokedDirectly = process.argv[1]?.endsWith('restore-drill-check.ts') ?? false;
if (invokedDirectly) {
  main().catch((e: unknown) => {
    console.error(`DRILL CHECK FAILED [internal]: ${e instanceof Error ? e.message : String(e)}`);
    process.exit(3);
  });
}
