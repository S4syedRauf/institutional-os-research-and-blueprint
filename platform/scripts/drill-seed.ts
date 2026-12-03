/**
 * scripts/drill-seed.ts — SYNTHETIC data for the restore drill (T-1.3). Never real records.
 *
 * Two tenants, a small org tree, N persons, a few accounts/grants/relationships and M audit events per
 * tenant. The volume flag exists so the drill can be sized: `--persons 1000000` is what turns the drill's
 * duration into a basis for an RTO claim instead of a guess on an empty database.
 *
 *   tsx scripts/drill-seed.ts --url postgres://... --persons 5000 --audit-events 500
 */
import pg from 'pg';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export interface SeedOptions {
  persons: number;
  auditEvents: number;
  /** Prefix for the synthetic names, so a drill database is recognisable in a dump. */
  label?: string;
  /**
   * How many tenants to spread the data over (default 2, the minimum that proves isolation). Sizing runs use
   * 3+ so a per-tenant cost — the audit trigger serialises per tenant — is visible instead of averaged away.
   */
  tenants?: number;
}

export interface SeedSummary {
  tenants: string[];
  persons: number;
  auditEvents: number;
}

/** Deterministic ids: ...d11a, ...d11b, ...d11c, so a drill database is reproducible. */
const tenantId = (i: number): string => `00000000-0000-4000-8000-00000000d1${(0x1a + i).toString(16)}`;

/**
 * Seeds through ONE superuser connection, on purpose: the drill needs data on both sides of a tenant
 * boundary to prove that the restore keeps them apart.
 */
export async function seedDrillData(url: string, opts: SeedOptions): Promise<SeedSummary> {
  // tenant.slug has a check constraint: lower-case alphanumerics and dashes only.
  const label = (opts.label ?? 'drill').toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  const c = new pg.Client({ connectionString: url, connectionTimeoutMillis: 10_000 });
  await c.connect();
  try {
    // Every row this script writes is a fixture, and the authz triggers (migration 0010) record it. Declaring the
    // source means reconciliation reports those events as `seed` instead of `unattributed` — a superuser write with
    // no declared source is a finding, and a seeder is not that. It is NOT a security control: a superuser can set
    // the same GUC. See ADR-0013 §"What is NOT detected".
    await c.query("select set_config('app.write_source', 'seed', false)");
    await c.query('begin');
    await c.query('set local statement_timeout = 0');
    const tenantCount = Math.max(2, Math.floor(opts.tenants ?? 2));
    const ids = Array.from({ length: tenantCount }, (_, i) => tenantId(i));
    for (const [i, id] of ids.entries()) {
      const suffix = String.fromCharCode(97 + i);
      await c.query('insert into tenant (id, slug, name) values ($1,$2,$3) on conflict (id) do nothing', [id, `${label}-${suffix}`, `${label} tenant ${suffix}`]);
      await c.query('insert into tenant_idp (tenant_id, issuer, audience) values ($1,$2,$3) on conflict do nothing',
        [id, `https://idp.drill.invalid/realms/${label}-${suffix}`, 'institution-os']);
      await c.query(`insert into org_unit (tenant_id, kind, name, path) values ($1,'group',$2,'grp'::ltree) on conflict do nothing`, [id, `${label} group`]);
      await c.query(`insert into org_unit (tenant_id, kind, name, path) values ($1,'campus',$2,'grp.c1'::ltree) on conflict do nothing`, [id, `${label} campus`]);
    }
    // Persons in bulk: generate_series keeps a 1M-row seed to a single statement. Tenant 0 gets all of them,
    // the others a tenth each, so both a large and a small tenant are exercised.
    for (const [i, id] of ids.entries()) {
      const count = i === 0 ? opts.persons : Math.max(1, Math.floor(opts.persons / 10));
      await c.query(
        `insert into person (id, tenant_id, org_path, given_name, family_name, date_of_birth)
         select gen_random_uuid(), $1, 'grp.c1'::ltree, $2 || g, $3, date '2010-01-01' + (g % 3000)
           from generate_series(1, $4) g`, [id, `${String.fromCharCode(65 + i)}`, label, count]);
    }
    // Accounts: one staff account per tenant with a group_admin grant, and (tenant 0 only) 100 student accounts
    // plus one guardian relationship, so the drill always has both sides of an access decision to check.
    for (const id of ids) {
      await c.query(
        `insert into account (id, tenant_id, issuer, subject, kind)
         select gen_random_uuid(), $1, i.issuer, 'sub-' || gen_random_uuid(), 'staff'
           from tenant_idp i where i.tenant_id = $1`, [id]);
      await c.query(
        `insert into role_grant (tenant_id, account_id, role, scope_path)
         select a.tenant_id, a.id, 'group_admin', 'grp'::ltree from account a where a.tenant_id = $1`, [id]);
    }
    await c.query(
      `insert into account (id, tenant_id, issuer, subject, kind, person_id)
       select gen_random_uuid(), p.tenant_id, i.issuer, 'sub-' || gen_random_uuid(), 'student', p.id
         from (select id, tenant_id from person where tenant_id = $1 order by id limit 100) p
         join tenant_idp i on i.tenant_id = p.tenant_id`, [ids[0]]);
    await c.query(
      `insert into relationship (tenant_id, subject_person_id, relation, object_person_id)
       select $1, (select id from person where tenant_id = $1 order by id limit 1),
              'guardian_of', (select id from person where tenant_id = $1 order by id desc limit 1)`, [ids[0]]);
    // Audit events: the trigger owns seq/prev/hash, so the insert only supplies the business fields. It runs
    // through the trigger on purpose — the chain is the thing being sized, and the trigger serialises inserts
    // per tenant (pg_advisory_xact_lock), which is exactly the cost a sizing run has to show.
    for (const tenant of ids) {
      await c.query("select set_config('app.tenant_id', $1, true)", [tenant]);
      await c.query(
        `insert into audit_event (tenant_id, seq, occurred_at, action, object_type, object_id, detail, hash)
         select $1, 0, now(), 'drill.seed', 'restore_drill', 'seed-' || g, jsonb_build_object('g', g), '\\x'
           from generate_series(1, $2) g`, [tenant, opts.auditEvents]);
    }
    await c.query('commit');
    const commitReturnedAt = new Date().toISOString();
    const diagnosticDir = process.env.IOS_RESTORE_DIAGNOSTICS_DIR;
    if (diagnosticDir) {
      const identity = (await c.query<{ database: string; role: string; pid: number; observed_at: string }>(
        'select current_database() as database, current_user as role, pg_backend_pid() as pid, clock_timestamp()::text as observed_at')).rows[0];
      const heads = (await c.query<{ tenant_id: string; count: string; max_seq: string | null }>(
        `select tenant_id::text, count(*)::text as count, max(seq)::text as max_seq
          from public.audit_event where tenant_id = any($1::uuid[]) group by tenant_id order by tenant_id`, [ids])).rows;
      const capture = { phase: 'seed_commit_returned_then_direct_committed_read',
        intendedInputs: { persons: opts.persons, explicitAuditEventsPerTenant: opts.auditEvents, tenants: tenantCount },
        commitReturnedAt, identity, perTenant: heads };
      mkdirSync(diagnosticDir, { recursive: true });
      writeFileSync(join(diagnosticDir, `${identity?.database ?? 'unknown'}-${process.pid}-seed.json`), `${JSON.stringify(capture, null, 2)}\n`);
      console.log(`B0_F02_SEED_CAPTURE ${JSON.stringify(capture)}`);
    }
    const { rows } = await c.query<{ n: string }>('select count(*)::text as n from person');
    const { rows: ev } = await c.query<{ n: string }>('select count(*)::text as n from audit_event');
    return { tenants: ids, persons: Number(rows[0]?.n ?? '0'), auditEvents: Number(ev[0]?.n ?? '0') };
  } catch (e) {
    await c.query('rollback').catch(() => undefined);
    throw e;
  } finally {
    await c.end();
  }
}

const invokedDirectly = process.argv[1]?.endsWith('drill-seed.ts') ?? false;
if (invokedDirectly) {
  const arg = (n: string, d: string): string => {
    const i = process.argv.indexOf(`--${n}`);
    return i > -1 ? (process.argv[i + 1] ?? d) : d;
  };
  const url = arg('url', '');
  if (!url) {
    console.error('usage: tsx scripts/drill-seed.ts --url <postgres url> [--persons 5000] [--audit-events 500] [--tenants 2]');
    process.exit(2);
  }
  seedDrillData(url, {
    persons: Number(arg('persons', '5000')),
    auditEvents: Number(arg('audit-events', '500')),
    tenants: Number(arg('tenants', '2')),
  })
    .then((s) => console.log(`seeded ${s.persons} persons, ${s.auditEvents} audit events, tenants ${s.tenants.length}`))
    .catch((e: unknown) => {
      console.error(`seed failed: ${e instanceof Error ? e.message : String(e)}`);
      process.exit(1);
    });
}
