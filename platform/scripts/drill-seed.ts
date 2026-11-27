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

export interface SeedOptions {
  persons: number;
  auditEvents: number;
  /** Prefix for the synthetic names, so a drill database is recognisable in a dump. */
  label?: string;
}

export interface SeedSummary {
  tenants: string[];
  persons: number;
  auditEvents: number;
}

const TENANT_A = '00000000-0000-4000-8000-00000000d11a';
const TENANT_B = '00000000-0000-4000-8000-00000000d11b';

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
    await c.query('begin');
    await c.query('set local statement_timeout = 0');
    for (const [id, suffix] of [[TENANT_A, 'a'], [TENANT_B, 'b']] as const) {
      await c.query('insert into tenant (id, slug, name) values ($1,$2,$3) on conflict (id) do nothing', [id, `${label}-${suffix}`, `${label} tenant ${suffix}`]);
      await c.query('insert into tenant_idp (tenant_id, issuer, audience) values ($1,$2,$3) on conflict do nothing',
        [id, `https://idp.drill.invalid/realms/${label}-${suffix}`, 'institution-os']);
      await c.query(`insert into org_unit (tenant_id, kind, name, path) values ($1,'group',$2,'grp'::ltree) on conflict do nothing`, [id, `${label} group`]);
      await c.query(`insert into org_unit (tenant_id, kind, name, path) values ($1,'campus',$2,'grp.c1'::ltree) on conflict do nothing`, [id, `${label} campus`]);
    }
    // Persons in bulk: generate_series keeps a 1M-row seed to a single statement.
    await c.query(
      `insert into person (id, tenant_id, org_path, given_name, family_name, date_of_birth)
       select gen_random_uuid(), $1, 'grp.c1'::ltree, 'P' || g, $2, date '2010-01-01' + (g % 3000)
         from generate_series(1, $3) g`, [TENANT_A, label, opts.persons]);
    await c.query(
      `insert into person (id, tenant_id, org_path, given_name, family_name, date_of_birth)
       select gen_random_uuid(), $1, 'grp.c1'::ltree, 'Q' || g, $2, date '2010-01-01' + (g % 3000)
         from generate_series(1, $3) g`, [TENANT_B, label, Math.max(1, Math.floor(opts.persons / 10))]);
    // Accounts: one admin per tenant plus one per 50 persons, and a guardian relationship per tenant.
    await c.query(
      `insert into account (id, tenant_id, issuer, subject, kind)
       select gen_random_uuid(), t.id, i.issuer, 'sub-' || gen_random_uuid(), 'staff'
         from (values ($1::uuid), ($2::uuid)) t(id) join tenant_idp i on i.tenant_id = t.id`, [TENANT_A, TENANT_B]);
    await c.query(
      `insert into role_grant (tenant_id, account_id, role, scope_path)
       select a.tenant_id, a.id, 'group_admin', 'grp'::ltree from account a where a.tenant_id in ($1,$2)`, [TENANT_A, TENANT_B]);
    await c.query(
      `insert into account (id, tenant_id, issuer, subject, kind, person_id)
       select gen_random_uuid(), p.tenant_id, i.issuer, 'sub-' || gen_random_uuid(), 'student', p.id
         from (select id, tenant_id from person where tenant_id = $1 order by id limit 100) p
         join tenant_idp i on i.tenant_id = p.tenant_id`, [TENANT_A]);
    await c.query(
      `insert into relationship (tenant_id, subject_person_id, relation, object_person_id)
       select $1, (select id from person where tenant_id = $1 order by id limit 1),
              'guardian_of', (select id from person where tenant_id = $1 order by id desc limit 1)`, [TENANT_A]);
    // Audit events: the trigger owns seq/prev/hash, so the insert only supplies the business fields.
    for (const tenant of [TENANT_A, TENANT_B]) {
      await c.query("select set_config('app.tenant_id', $1, true)", [tenant]);
      await c.query(
        `insert into audit_event (tenant_id, seq, occurred_at, action, object_type, object_id, detail, hash)
         select $1, 0, now(), 'drill.seed', 'restore_drill', 'seed-' || g, jsonb_build_object('g', g), '\\x'
           from generate_series(1, $2) g`, [tenant, opts.auditEvents]);
    }
    await c.query('commit');
    const { rows } = await c.query<{ n: string }>('select count(*)::text as n from person');
    const { rows: ev } = await c.query<{ n: string }>('select count(*)::text as n from audit_event');
    return { tenants: [TENANT_A, TENANT_B], persons: Number(rows[0]?.n ?? '0'), auditEvents: Number(ev[0]?.n ?? '0') };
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
    console.error('usage: tsx scripts/drill-seed.ts --url <postgres url> [--persons 5000] [--audit-events 500]');
    process.exit(2);
  }
  seedDrillData(url, { persons: Number(arg('persons', '5000')), auditEvents: Number(arg('audit-events', '500')) })
    .then((s) => console.log(`seeded ${s.persons} persons, ${s.auditEvents} audit events, tenants ${s.tenants.length}`))
    .catch((e: unknown) => {
      console.error(`seed failed: ${e instanceof Error ? e.message : String(e)}`);
      process.exit(1);
    });
}
