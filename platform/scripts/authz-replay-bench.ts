/**
 * scripts/authz-replay-bench.ts — A2 item: size the set-based replay at the size the brief names.
 *
 * The brief's target: 110,000 distinct rows and 1,000,000 events over those rows, replay at 110,000 rows under
 * 30 seconds. This script seeds exactly that (through the real triggers, so the events are the events a real
 * tenant would produce), then times:
 *   1. `app.authz_replay()` at head,
 *   2. `app.authz_replay_digest()` at head (what the reconciler and the anchor producer actually call),
 *   3. the quadratic oracle, if `--oracle` is given, so the improvement is measured rather than asserted.
 *
 * Numbers are RECORDED, never tuned against: the seed shape and the limits are arguments, and the output is JSON
 * so a workflow can keep it.
 *
 * Usage:
 *   npx tsx scripts/authz-replay-bench.ts --database-url postgres://.../ios_replay_bench \
 *     [--rows 110000] [--events 1000000] [--oracle] [--result replay-bench.json]
 */
import { writeFileSync } from 'node:fs';
import pg from 'pg';
const arg = (name: string): string | undefined => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
};
const flag = (name: string): boolean => process.argv.includes(`--${name}`);
async function main(): Promise<void> {
  const url = arg('database-url');
  if (!url) {
    console.error('authz-replay-bench: --database-url is required');
    process.exit(2);
  }
  const rows = Number(arg('rows') ?? 110_000);
  const targetEvents = Number(arg('events') ?? 1_000_000);
  const c = new pg.Client({ connectionString: url, connectionTimeoutMillis: 10_000 });
  await c.connect();
  const out: Record<string, unknown> = {
    rows, targetEvents, measuredAt: new Date().toISOString(), node: process.version,
  };
  try {
    await c.query("set statement_timeout = '5400s'");
    await c.query("select set_config('app.write_source', 'replay-bench', false)");
    const tenant = (await c.query<{ id: string }>(
      "insert into tenant (id, slug, name) values (gen_random_uuid(), 'replay-bench', 'replay bench') returning id::text")).rows[0]!.id;
    out.tenantId = tenant;
    await c.query("insert into org_unit (tenant_id, kind, name, path) values ($1, 'group', 'bench', 'bench'::ltree)", [tenant]);

    // --- seed: one insert per distinct row, then whole-table updates until the event count is reached ----------
    let t = Date.now();
    await c.query(
      `insert into org_unit (tenant_id, kind, name, path)
       select $1, 'campus', 'r' || i, ('bench.r' || i)::ltree from generate_series(1, $2::int) i`, [tenant, rows]);
    out.seedInsertMs = Date.now() - t;
    const afterInsert = Number((await c.query<{ n: string }>(
      'select count(*)::text as n from audit_event where tenant_id = $1', [tenant])).rows[0]!.n);
    // Each pass is one UPDATE over every row, so events grow by `rows` per pass: cheap to reason about, and it
    // produces exactly the shape that hurts a per-row fold (many events per row, few distinct rows).
    const passes = Math.max(0, Math.ceil((targetEvents - afterInsert) / rows));
    t = Date.now();
    for (let p = 0; p < passes; p += 1) {
      await c.query("update org_unit set name = name || 'x' where tenant_id = $1 and kind = 'campus'", [tenant]);
    }
    out.seedUpdateMs = Date.now() - t;
    out.updatePasses = passes;
    out.events = Number((await c.query<{ n: string }>(
      'select count(*)::text as n from audit_event where tenant_id = $1', [tenant])).rows[0]!.n);
    out.headSeq = Number((await c.query<{ s: string }>(
      'select coalesce(max(seq),0)::text as s from audit_event where tenant_id = $1', [tenant])).rows[0]!.s);
    await c.query('analyze audit_event');

    // --- 1 + 2. the fold, and the digest the reconciler calls ------------------------------------------------
    t = Date.now();
    const replayed = (await c.query<{ n: string }>(
      'select count(*)::text as n from app.authz_replay($1, $2)', [tenant, out.headSeq])).rows[0]!.n;
    out.replayMs = Date.now() - t;
    out.replayRows = Number(replayed);
    t = Date.now();
    await c.query('select digest, row_count from app.authz_replay_digest($1, $2)', [tenant, out.headSeq]);
    out.replayDigestMs = Date.now() - t;

    // --- 3. the plan, so the number can be explained rather than merely reported -------------------------------
    // `explain (format text)` returns one column literally named "QUERY PLAN", so the value is taken positionally.
    const plan = (await c.query(
      `explain (analyze, buffers, format text) select tbl, row_id, doc from app.authz_replay($1, $2)`,
      [tenant, out.headSeq])).rows.map((r) => String(Object.values(r as Record<string, unknown>)[0]));
    out.explain = plan;
    console.log(plan.join('\n'));

    // --- 4. the oracle, for comparison (opt-in: it is quadratic and can take hours) ----------------------------
    if (flag('oracle')) {
      t = Date.now();
      await c.query('select count(*) from app.authz_replay_oracle($1, $2)', [tenant, out.headSeq]);
      out.oracleMs = Date.now() - t;
    }
  } finally {
    await c.end();
  }
  console.log(JSON.stringify(out, null, 2));
  const dest = arg('result');
  if (dest) writeFileSync(dest, JSON.stringify(out, null, 2) + '\n');
}
main().catch((e: unknown) => { console.error(e); process.exit(1); });
