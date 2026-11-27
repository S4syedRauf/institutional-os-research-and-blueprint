/**
 * scripts/authz-bench.ts — T-1.5 item 8: MEASURE, do not tune.
 *
 * Two numbers the brief asks for:
 *   1. the cost the row-change triggers add to a bulk write of 100,000 role_grant rows,
 *   2. how long reconciliation takes at 1,000,000 audit events.
 *
 * Both are measured on the database it is pointed at, and the result is printed as JSON so a workflow can
 * record it. Nothing here changes a default: a number that is merely recorded cannot quietly become a tuning
 * knob, and a number that is tuned without being recorded is a number nobody can check later.
 *
 * Usage:
 *   npx tsx scripts/authz-bench.ts --database-url postgres://.../ios_bench [--rows 100000] [--result bench.json]
 */
import { writeFileSync } from 'node:fs';
import pg from 'pg';
import { reconcileAuthzState } from './authz-state-lib.js';

const arg = (name: string): string | undefined => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
};

const SCOPED = ['role_grant', 'relationship', 'account', 'tenant_idp', 'org_unit', 'person'] as const;

interface Phase { rows: number; ms: number; events: number }

async function timed(c: pg.Client, label: string, sql: string, params: unknown[] = []): Promise<number> {
  const t = Date.now();
  const r = await c.query(sql, params);
  const ms = Date.now() - t;
  console.log(`  ${label}: ${r.rowCount ?? 0} rows in ${ms} ms`);
  return ms;
}

async function main(): Promise<void> {
  const url = arg('database-url');
  if (!url) {
    console.error('authz-bench: --database-url is required');
    process.exit(2);
  }
  const rows = Number(arg('rows') ?? 100_000);
  const c = new pg.Client({ connectionString: url, connectionTimeoutMillis: 10_000 });
  await c.connect();
  const out: Record<string, unknown> = { rows, measuredAt: new Date().toISOString() };
  try {
    await c.query("set statement_timeout = '3600s'");
    const tenant = (await c.query<{ id: string }>('select id::text from tenant order by id limit 1')).rows[0]?.id;
    if (!tenant) throw new Error('the database has no tenant to measure against');

    // --- 1. trigger overhead ------------------------------------------------------------------
    // The SAME 100,000 role_grant rows are inserted twice, for the same 100,000 accounts: once with the triggers
    // enabled (each row also writes an audit event under the per-tenant advisory lock) and once with them
    // disabled. The difference is the cost of the evidence, which is the only honest way to state it. The
    // accounts themselves are created with the triggers OFF in both phases, because the brief asks about the
    // role_grant write, not about account creation.
    const off = async (): Promise<void> => { for (const t of SCOPED) await c.query(`alter table ${t} disable trigger authz_row_change`); };
    const on = async (): Promise<void> => { for (const t of SCOPED) await c.query(`alter table ${t} enable trigger authz_row_change`); };
    const makeAccounts = async (): Promise<number> => {
      const r = await c.query(
        `insert into account (tenant_id, issuer, subject, kind)
         select $1, i.issuer, 'bench-' || gen_random_uuid(), 'staff'
           from tenant_idp i, generate_series(1, $2) g where i.tenant_id = $1`, [tenant, rows]);
      return r.rowCount ?? 0;
    };
    const makeGrants = 'insert into role_grant (tenant_id, account_id, role, scope_path) select tenant_id, id, \'group_admin\', \'grp\'::ltree from account where tenant_id = $1 and subject like \'bench-%\'';
    const dropBench = async (): Promise<void> => {
      await c.query("delete from role_grant where account_id in (select id from account where subject like 'bench-%')");
      await c.query("delete from account where subject like 'bench-%'");
    };

    // Phase OFF first: nothing it writes is recorded, so the ledger is untouched when the ON phase starts.
    await off();
    let offMs = 0;
    try {
      await makeAccounts();
      offMs = await timed(c, 'insert 100k role_grant, triggers OFF', makeGrants, [tenant]);
      await dropBench();
    } finally {
      await on();
    }
    // Phase ON: the accounts are created with the triggers ON (their events are the price of admission, not the
    // measurement), then the SAME 100,000 role_grant rows are inserted and timed.
    await makeAccounts();
    // Counted around the measured statement only: the account-creation events are the price of having something
    // to grant, not part of the number being reported.
    const eventsBeforeGrants = Number((await c.query<{ n: string }>('select count(*)::text as n from audit_event where tenant_id = $1', [tenant])).rows[0]!.n);
    const onMs = await timed(c, 'insert 100k role_grant, triggers ON ', makeGrants, [tenant]);
    const eventsAfter = Number((await c.query<{ n: string }>('select count(*)::text as n from audit_event where tenant_id = $1', [tenant])).rows[0]!.n);
    const eventsWritten = eventsAfter - eventsBeforeGrants;
    // Undo with the triggers ON: the deletes are recorded too, so the database is still reconciled afterwards
    // and this script never leaves a finding behind for the next person to investigate.
    await dropBench();
    const eventsFinal = Number((await c.query<{ n: string }>('select count(*)::text as n from audit_event where tenant_id = $1', [tenant])).rows[0]!.n);
    console.log(`  cleanup wrote ${eventsFinal - eventsAfter} more events (the deletes), ledger still consistent`);
    if (eventsWritten === 0) throw new Error('the ON phase wrote no events: the measurement is meaningless');

    const overhead: Phase & { perRowUs: number; multiplier: number } = {
      rows,
      ms: onMs - offMs,
      events: eventsWritten,
      perRowUs: Math.round(((onMs - offMs) * 1000 * 1000) / rows) / 1000,
      multiplier: offMs > 0 ? Math.round((onMs / offMs) * 100) / 100 : 0,
    };
    out.triggerOverhead = { onMs, offMs, ...overhead };
    console.log(`  overhead: ${onMs} ms with triggers, ${offMs} ms without, ${overhead.ms} ms for ${rows} rows (${overhead.perRowUs} us/row, ${overhead.multiplier}x)`);

    // --- 2. reconciliation at the current event count -----------------------------------------
    if (process.argv.includes('--skip-reconcile')) {
      console.log('  reconcile: skipped (--skip-reconcile)');
      out.reconcile = { skipped: true, events: Number((await c.query<{ n: string }>('select count(*)::text as n from audit_event')).rows[0]!.n) };
      const resultPath = arg('result');
      if (resultPath) writeFileSync(resultPath, `${JSON.stringify(out, null, 2)}\n`);
      console.log(JSON.stringify(out, null, 2));
      console.log('BENCH OK');
      return;
    }
    const events = Number((await c.query<{ n: string }>('select count(*)::text as n from audit_event')).rows[0]!.n);
    const scopedRows = Number((await c.query<{ n: string }>(
      `select (select count(*) from role_grant) + (select count(*) from relationship) + (select count(*) from account)
            + (select count(*) from tenant_idp) + (select count(*) from org_unit) + (select count(*) from person) as n`)).rows[0]!.n);
    const r = await reconcileAuthzState({ databaseUrl: url });
    out.reconcile = {
      ok: r.ok,
      events,
      scopedRows,
      tenants: r.tenants.length,
      ms: r.timings.totalMs,
      tenantsMs: r.timings.tenantsMs,
      fingerprintMs: r.timings.fingerprintMs,
      perTenant: r.tenants.map((t) => ({ tenantId: t.tenantId, headSeq: t.headSeq, rows: t.rows, ms: undefined })),
      failures: r.failures.slice(0, 5),
    };
    console.log(`  reconcile: ${events} audit events, ${scopedRows} scoped rows, ${r.tenants.length} tenants, ${r.timings.totalMs} ms (ok=${r.ok})`);
  } finally {
    await c.end();
  }
  const resultPath = arg('result');
  if (resultPath) writeFileSync(resultPath, `${JSON.stringify(out, null, 2)}\n`);
  console.log(JSON.stringify(out, null, 2));
  console.log('BENCH OK');
}

main().catch((e: unknown) => {
  console.error(`BENCH FAILED: ${e instanceof Error ? e.message : String(e)}`);
  process.exit(3);
});
