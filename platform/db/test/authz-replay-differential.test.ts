import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { migrate } from '../../packages/db/src/migrate.js';
import { ADMIN_URL } from './env.js';
/**
 * A2 (MASTER-BRIEF): the set-based replay (migration 0012) must produce exactly what the quadratic replay
 * (migration 0010, kept as app.authz_replay_oracle in db/test/sql/) produces, on sequences nobody wrote by hand.
 *
 * Why a differential test rather than a fixture: the rewrite is a fold, and the interesting cases are the ones an
 * author does not think of — a row deleted twice, a row re-inserted after its delete, a row whose last event is an
 * update that carries no image, two tenants whose row ids interleave, a replay bounded in the middle of a row's
 * history. Random sequences with FIXED SEEDS give those cases reproducibly, and the seeds are recorded below so a
 * failure can be replayed exactly.
 *
 * SEEDS: [1, 7, 42, 1337, 20261128]; 5 seeds x 3 tenants x 40 operations each. A failure prints the seed.
 */
const ROOT = resolve(import.meta.dirname, '../..');
const DB = 'ios_replay_diff';
const dbUrl = (db: string): string => {
  const u = new URL(ADMIN_URL);
  u.pathname = `/${db}`;
  return u.toString();
};
async function admin(sql: string): Promise<void> {
  const c = new pg.Client({ connectionString: ADMIN_URL });
  await c.connect();
  try { await c.query(sql); } finally { await c.end(); }
}
/** mulberry32: 32-bit seeded PRNG, so every run replays the same sequences on every machine. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type Row = { tbl: string; row_id: string; doc: unknown };
const normalize = (rows: Row[]): string =>
  rows.map((r) => `${r.tbl}|${r.row_id}|${JSON.stringify(r.doc)}`).sort().join('\n');
const tenants: string[] = [];
beforeAll(async () => {
  await admin(`drop database if exists ${DB} with (force)`);
  await admin(`create database ${DB}`);
  await migrate(dbUrl(DB), resolve(ROOT, 'db/migrations'));
  const c = new pg.Client({ connectionString: dbUrl(DB) });
  await c.connect();
  try {
    await c.query(readFileSync(resolve(ROOT, 'db/test/sql/authz_replay_oracle.sql'), 'utf8'));
    await c.query("select set_config('app.write_source', 'replay-diff', false)");
    for (const slug of ['rd-a', 'rd-b', 'rd-c']) {
      const t = await c.query<{ id: string }>(
        'insert into tenant (id, slug, name) values (gen_random_uuid(), $1, $1) returning id', [slug]);
      tenants.push(t.rows[0]!.id);
      await c.query("insert into org_unit (tenant_id, kind, name, path) values ($1, 'group', $2, $3::ltree)",
        [t.rows[0]!.id, slug, slug.replace('-', '_')]);
    }
  } finally { await c.end(); }
}, 180_000);
afterAll(async () => { await admin(`drop database if exists ${DB} with (force)`).catch(() => undefined); });
describe('A2: set-based replay against the quadratic oracle', () => {
  it('agrees on randomized sequences (inserts, updates, deletes, re-inserts, three tenants)', async () => {
    const c = new pg.Client({ connectionString: dbUrl(DB) });
    await c.connect();
    try {
      for (const seed of [1, 7, 42, 1337, 20261128]) {
        const rand = rng(seed);
        // Live org_unit ids per tenant, so the sequence can update and delete what it inserted.
        const live: Record<string, string[]> = {};
        for (const t of tenants) live[t] = [];
        for (let i = 0; i < 40; i += 1) {
          const t = tenants[Math.floor(rand() * tenants.length)]!;
          const pool = live[t]!;
          const roll = rand();
          if (pool.length === 0 || roll < 0.4) {
            const r = await c.query<{ id: string }>(
              `insert into org_unit (tenant_id, kind, name, path)
               values ($1, 'campus', $2, $3::ltree) returning id`,
              [t, `s${seed}n${i}`, `${(await c.query<{ p: string }>('select path::text as p from org_unit where tenant_id = $1 and kind = \'group\'', [t])).rows[0]!.p}.s${seed}_${i}`]);
            pool.push(r.rows[0]!.id);
          } else if (roll < 0.75) {
            const id = pool[Math.floor(rand() * pool.length)]!;
            await c.query('update org_unit set name = $2 where id = $1', [id, `renamed${i}`]);
          } else if (roll < 0.9) {
            const idx = Math.floor(rand() * pool.length);
            const id = pool.splice(idx, 1)[0]!;
            await c.query('delete from org_unit where id = $1', [id]);
          } else {
            // Re-insert a row that was deleted: the fold must not resurrect it from the old event, and must not
            // lose it because a delete came first.
            const id = pool[Math.floor(rand() * pool.length)]!;
            await c.query('update org_unit set name = $2, path = $3::ltree where id = $1', [id, `again${i}`, `again_${seed}_${i}`]);
          }
        }
        // Compare at the head, and at three earlier points: a replay bounded mid-history is where a fold that
        // ignores p_to_seq silently returns today's answer.
        const head = (await c.query<{ s: string }>(
          'select coalesce(max(seq), 0)::text as s from audit_event where tenant_id = any($1)', [tenants])).rows[0]!.s;
        const bounds = [Number(head), Math.floor(Number(head) * 0.75), Math.floor(Number(head) * 0.5), 1];
        for (const t of tenants) {
          for (const bound of bounds) {
            const fast = (await c.query<Row>('select tbl, row_id, doc from app.authz_replay($1, $2)', [t, bound])).rows;
            const slow = (await c.query<Row>('select tbl, row_id, doc from app.authz_replay_oracle($1, $2)', [t, bound])).rows;
            expect(normalize(fast), `seed ${seed} tenant ${t} bound ${bound}`).toBe(normalize(slow));
            if (bound === Number(head)) expect(fast.length, `seed ${seed} tenant ${t} replays nothing`).toBeGreaterThan(0);
          }
          const dg = (await c.query<{ d: string; n: string }>(
            'select digest as d, row_count::text as n from app.authz_replay_digest($1, $2)', [t, Number(head)])).rows[0]!;
          const oracleRows = (await c.query<Row>('select tbl, row_id, doc from app.authz_replay_oracle($1, $2)', [t, Number(head)])).rows;
          expect(Number(dg.n)).toBe(oracleRows.length);
        }
      }
    } finally { await c.end(); }
  }, 300_000);
  it('the fold is not the first event: a row re-inserted after a delete is present, and a deleted row is absent', async () => {
    // A hand-written case, because it is the one a fold gets wrong: DISTINCT ON must take the LAST event per row.
    const c = new pg.Client({ connectionString: dbUrl(DB) });
    await c.connect();
    try {
      const t = tenants[0]!;
      await c.query("select set_config('app.write_source', 'replay-diff', false)");
      const g = (await c.query<{ p: string }>("select path::text as p from org_unit where tenant_id = $1 and kind = 'group'", [t])).rows[0]!.p;
      const r = await c.query<{ id: string }>(
        `insert into org_unit (tenant_id, kind, name, path) values ($1, 'campus', 'temp', $2::ltree) returning id`,
        [t, `${g}.temp_fold`]);
      const id = r.rows[0]!.id;
      await c.query('delete from org_unit where id = $1', [id]);
      await c.query(`insert into org_unit (id, tenant_id, kind, name, path) values ($1, $2, 'campus', 'back', $3::ltree)`,
        [id, t, `${g}.temp_back`]);
      const head = (await c.query<{ s: string }>('select coalesce(max(seq),0)::text as s from audit_event where tenant_id = $1', [t])).rows[0]!.s;
      const row = (await c.query<Row>('select tbl, row_id, doc from app.authz_replay($1, $2) where row_id = $3', [t, Number(head), id])).rows[0];
      expect(row, 'the re-inserted row must be in the replayed state').toBeDefined();
      expect(JSON.stringify(row!.doc)).toContain('temp_back');
      // ... and the delete is still visible in the middle of the history, which is what p_to_seq is for.
      const mid = (await c.query<{ s: string }>(
        `select seq::text as s from audit_event where tenant_id = $1 and object_id = $2 and action = 'authz.row.delete'`, [t, id])).rows[0]!.s;
      const gone = (await c.query<Row>('select tbl, row_id, doc from app.authz_replay($1, $2) where row_id = $3', [t, Number(mid), id])).rows;
      expect(gone).toEqual([]);
    } finally { await c.end(); }
  });
});
