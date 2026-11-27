/**
 * scripts/restore-drill-check.ts — the assertions half of the restore drill (T-1.3), called by
 * ops/backup-restore-drill.sh after pg_restore. Split out so the checks are one implementation used by
 * the shell drill, the Vitest drill test and the scheduled workflow.
 *
 * A restore is only a restore if the SECURITY came back with the data. So, comparing a manifest taken
 * from the source at dump time with the restored database:
 *   1. every table exists with the same row count, and no table is empty (an empty dump must not "pass"),
 *   2. row-level security is ENABLED and FORCED on all 8 tenant tables,
 *   3. every policy is still there (same count per table),
 *   4. the three audit triggers are still there (no --disable-triggers anywhere),
 *   5. ios_app still cannot bypass RLS and owns nothing (the real assertLeastPrivilege, not a copy),
 *   6. app.verify_audit_chain() returns null for every tenant — the chain survived the dump,
 *   7. one new audit event, inserted as ios_app, continues the chain (seq + 1) and verifies again.
 *
 * Exit 0 = every check held. Exit 3 = a check failed (DRILL CHECK FAILED [reason]).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import pg from 'pg';
import { assertLeastPrivilege } from '../packages/db/src/index.js';

/** The eight tables that carry tenant data and must come back with RLS forced. */
export const TENANT_TABLES = ['tenant', 'org_unit', 'tenant_idp', 'person', 'account', 'role_grant', 'relationship', 'audit_event'] as const;
export const AUDIT_TRIGGERS = ['audit_event_chain', 'audit_event_no_update', 'audit_event_no_truncate'] as const;

export interface TableShape { count: number; rls: boolean; forceRls: boolean; policies: number }
export interface Manifest {
  tables: Record<string, TableShape>;
  triggers: string[];
  tenants: string[];
  chain: Record<string, { brokenAt: number | null; maxSeq: number }>;
}
export interface DrillResult {
  ok: boolean;
  checkedAt: string;
  durationMs: number;
  dump: { bytes: number; sha256: string };
  scratchDatabase: string;
  tables: Record<string, number>;
  rlsForced: Record<string, boolean>;
  policies: Record<string, number>;
  auditTriggers: string[];
  chain: Record<string, { verified: boolean; brokenAt: number | null }>;
  newAuditEvent?: { tenantId: string; seq: number; verified: boolean };
  failures: string[];
}

const arg = (name: string): string | undefined => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
};
const required = (name: string): string => {
  const v = arg(name);
  if (!v) {
    console.error(`restore-drill-check: --${name} is required`);
    process.exit(2);
  }
  return v;
};

async function connect(url: string): Promise<pg.Client> {
  const c = new pg.Client({ connectionString: url, connectionTimeoutMillis: 10_000 });
  await c.connect();
  await c.query("set statement_timeout = '120s'");
  return c;
}

/** Everything the drill compares, read from one database. */
export async function readManifest(url: string): Promise<Manifest> {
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
    for (const r of shape.rows) {
      const { rows } = await c.query<{ n: string }>(`select count(*)::text as n from public."${r.relname.replace(/"/g, '""')}"`);
      tables[r.relname] = { count: Number(rows[0]?.n ?? '0'), rls: r.relrowsecurity, forceRls: r.relforcerowsecurity, policies: policyBy.get(r.relname) ?? 0 };
    }
    // to_regclass, not ::regclass: a dump with no schema at all must be reported as missing tables, not
    // crash the checker with "relation does not exist" (an empty dump is one of the failing proofs).
    const trig = await c.query<{ tgname: string }>(
      `select tgname from pg_trigger
        where not tgisinternal and tgrelid = to_regclass('public.audit_event')
        order by tgname`);
    // Same reason as the trigger query: a dump that carries no schema must be reported, not thrown.
    const hasTenant = await c.query<{ t: string | null }>("select to_regclass('public.tenant')::text as t");
    const tenants = hasTenant.rows[0]?.t
      ? await c.query<{ id: string }>('select id::text from tenant order by id')
      : { rows: [] as { id: string }[] };
    const chain: Manifest['chain'] = {};
    for (const t of tenants.rows) {
      const { rows } = await c.query<{ broken: string | null; max: string | null }>(
        'select app.verify_audit_chain($1)::text as broken, (select max(seq)::text from audit_event where tenant_id = $1) as max', [t.id]);
      chain[t.id] = { brokenAt: rows[0]?.broken ? Number(rows[0].broken) : null, maxSeq: Number(rows[0]?.max ?? '0') };
    }
    return { tables, triggers: trig.rows.map((r) => r.tgname), tenants: tenants.rows.map((r) => r.id), chain };
  } finally {
    await c.end();
  }
}

/** Compare a restored database against the source manifest. Returns the failures (empty = pass). */
export function compare(source: Manifest, restored: Manifest): string[] {
  const failures: string[] = [];
  for (const [name, s] of Object.entries(source.tables)) {
    const r = restored.tables[name];
    if (!r) { failures.push(`table_missing:${name}`); continue; }
    if (s.count === 0) failures.push(`table_empty_at_source:${name}`);
    if (r.count !== s.count) failures.push(`count_mismatch:${name}:source=${s.count}:restored=${r.count}`);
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
  for (const t of source.tenants) {
    const r = restored.chain[t];
    if (!r) { failures.push(`tenant_missing:${t}`); continue; }
    if (r.brokenAt !== null) failures.push(`audit_chain_broken:${t}:${r.brokenAt}`);
    if (r.maxSeq !== source.chain[t]?.maxSeq) failures.push(`audit_seq_mismatch:${t}:source=${source.chain[t]?.maxSeq}:restored=${r.maxSeq}`);
  }
  return failures;
}

/**
 * Insert one audit event as the API role and prove the chain continues from where the restore left it.
 * This is the check that catches a restore which dropped the trigger: without it the insert would be
 * accepted with whatever hash the caller supplied.
 */
export async function probeNewAuditEvent(appUrl: string, tenantId: string, accountId: string, expectedSeq: number): Promise<{ seq: number; verified: boolean }> {
  const pool = new pg.Pool({ connectionString: appUrl, max: 1, connectionTimeoutMillis: 10_000 });
  const client = await pool.connect();
  try {
    await client.query('begin');
    // Transaction-local context: app.tenant_id() is what both the audit trigger and verify_audit_chain()
    // read. Verifying on the same connection is required — as ios_app the function refuses to verify a
    // tenant other than the one in context (only a superuser session may verify any tenant).
    // Both halves of the context: tenant AND actor. Without the actor the audit_read policy (actor_id =
    // app.account_id()) hides the row from the role that just wrote it, which is the correct behaviour.
    await client.query("select set_config('app.tenant_id', $1, true), set_config('app.account_id', $2, true)", [tenantId, accountId]);
    await client.query(
      `insert into audit_event (tenant_id, seq, occurred_at, action, object_type, object_id, detail, hash)
       values (app.tenant_id(), 0, now(), 'drill.restore_probe', 'restore_drill', $1, '{}'::jsonb, '\\x')`,
      [`probe-${Date.now()}`]);
    const { rows } = await client.query<{ seq: string }>('select seq::text from audit_event where tenant_id = $1 order by seq desc limit 1', [tenantId]);
    const seq = Number(rows[0]?.seq ?? '0');
    const { rows: v } = await client.query<{ broken: string | null }>('select app.verify_audit_chain($1)::text as broken', [tenantId]);
    await client.query('commit');
    const verified = v[0]?.broken === null;
    if (!verified) throw new Error(`chain broke at ${v[0]?.broken} after the probe insert`);
    if (seq !== expectedSeq + 1) throw new Error(`probe seq ${seq}, expected ${expectedSeq + 1}: the chain did not continue`);
    return { seq, verified };
  } finally {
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
  const sourceUrl = required('source-url');
  const scratchUrl = required('scratch-url');
  const dumpPath = required('dump');
  const resultPath = arg('result') ?? 'drill-result.json';
  const startedMs = Number(arg('started-ms') ?? Date.now());
  const appUrl = arg('app-url');
  const dumpBytes = Number(arg('dump-bytes') ?? readFileSync(dumpPath).byteLength);
  const dumpSha = arg('dump-sha256') ?? createHash('sha256').update(readFileSync(dumpPath)).digest('hex');
  const scratchDatabase = new URL(scratchUrl).pathname.replace(/^\//, '');

  const failures: string[] = [];
  const source = await readManifest(sourceUrl);
  const restored = await readManifest(scratchUrl);
  failures.push(...compare(source, restored));

  // The API role must still be harmless in the restored database.
  const appPool = new pg.Pool({ connectionString: appUrl ?? scratchUrl, max: 1, connectionTimeoutMillis: 10_000 });
  try {
    await assertLeastPrivilege(appPool);
  } catch (e) {
    failures.push(`least_privilege:${e instanceof Error ? e.message : String(e)}`);
  } finally {
    await appPool.end();
  }

  // One new event, as the app role, continuing the restored chain.
  let probe: { seq: number; verified: boolean } | undefined;
  const probeTenant = source.tenants[0];
  if (!appUrl) {
    failures.push('app_url_missing:the drill must prove the API role can still append to the restored ledger');
  } else if (probeTenant && failures.length === 0) {
    try {
      const actor = await firstAccountId(scratchUrl, probeTenant);
      if (!actor) throw new Error('the restored database has no account to act as');
      probe = await probeNewAuditEvent(appUrl, probeTenant, actor, restored.chain[probeTenant]?.maxSeq ?? 0);
    } catch (e) {
      failures.push(`audit_probe_failed:${e instanceof Error ? e.message : String(e)}`);
    }
  }

  const result: DrillResult = {
    ok: failures.length === 0,
    checkedAt: new Date().toISOString(),
    durationMs: Date.now() - startedMs,
    dump: { bytes: dumpBytes, sha256: dumpSha },
    scratchDatabase,
    tables: Object.fromEntries(Object.entries(restored.tables).map(([k, v]) => [k, v.count])),
    rlsForced: Object.fromEntries(TENANT_TABLES.map((t) => [t, restored.tables[t]?.forceRls ?? false])),
    policies: Object.fromEntries(Object.entries(restored.tables).map(([k, v]) => [k, v.policies])),
    auditTriggers: restored.triggers,
    chain: Object.fromEntries(Object.entries(restored.chain).map(([k, v]) => [k, { verified: v.brokenAt === null, brokenAt: v.brokenAt }])),
    ...(probe ? { newAuditEvent: { tenantId: probeTenant ?? '', seq: probe.seq, verified: probe.verified } } : {}),
    failures,
  };
  writeFileSync(resultPath, `${JSON.stringify(result, null, 2)}\n`);

  if (failures.length) {
    for (const f of failures) console.error(`  check failed: ${f}`);
    console.error(`DRILL CHECK FAILED [${failures[0]}]: ${failures.length} check(s) failed; details in ${resultPath}`);
    process.exit(3);
  }
  console.log(`  checks: ${Object.keys(restored.tables).length} tables, ${restored.tenants.length} tenants, chain verified, probe seq ${probe?.seq ?? '-'}, ${result.durationMs} ms, dump ${dumpBytes} bytes`);
  console.log('DRILL CHECK OK');
}

const invokedDirectly = process.argv[1]?.endsWith('restore-drill-check.ts') ?? false;
if (invokedDirectly) {
  main().catch((e: unknown) => {
    console.error(`DRILL CHECK FAILED [internal]: ${e instanceof Error ? e.message : String(e)}`);
    process.exit(3);
  });
}
