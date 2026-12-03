/** B0-F02 observations only: never changes context, permissions, ledger or the probe verdict. */
import type pg from 'pg';

type Reader = Pick<pg.Client, 'query'>;
interface HeadRow { tenant_id: string; count: string; max_seq: string | null }
interface Identity extends pg.QueryResultRow {
  database: string;
  role: string;
  session_user: string;
  pid: number;
  tenant_setting: string | null;
  actor_setting: string | null;
  account_setting: string | null;
  tenant_function: string | null;
  account_function: string | null;
  snapshot: string;
  xid: string | null;
  role_superuser: boolean;
  role_bypassrls: boolean;
}
export interface ProbeDiagnosticInput {
  tenantId: string;
  manifestHeads: Record<string, number>;
  restoredHeads: Record<string, number>;
  expectedSeq: number;
  returned: { seq: string; id: string; tenant_id: string; actor_id: string | null };
  existingVisibleLatest: { seq: string | undefined; tenant: string | undefined };
}
const IDENTITY = `select current_database() as database, current_user as role, session_user,
  pg_backend_pid() as pid, current_setting('app.tenant_id', true) as tenant_setting,
  current_setting('app.actor_id', true) as actor_setting,
  current_setting('app.account_id', true) as account_setting,
  app.tenant_id()::text as tenant_function, app.account_id()::text as account_function,
  txid_current_snapshot()::text as snapshot, pg_current_xact_id_if_assigned()::text as xid,
  (select rolsuper from pg_roles where rolname = current_user) as role_superuser,
  (select rolbypassrls from pg_roles where rolname = current_user) as role_bypassrls`;
const HEADS = `select tenant_id::text, count(*)::text as count, max(seq)::text as max_seq
  from public.audit_event where tenant_id = any($1::uuid[]) group by tenant_id order by tenant_id`;
const perTenant = (tenants: string[], rows: HeadRow[]) => Object.fromEntries(tenants.map((tenant) => {
  const row = rows.find((r) => r.tenant_id === tenant);
  return [tenant, { count: Number(row?.count ?? 0), maxSeq: row?.max_seq == null ? null : Number(row.max_seq) }];
}));

/**
 * Called AFTER INSERT and BEFORE the original COMMIT. The separate privileged observer cannot see the
 * uncommitted probe; its direct table counts describe committed restored state, not post-probe state.
 * Sequence last_value is nontransactional and may include that INSERT. seq itself has no sequence owner.
 */
export async function captureRestoreProbe(probe: Reader, observer: Reader, input: ProbeDiagnosticInput) {
  const startedAt = new Date().toISOString();
  const tenants = Object.keys(input.manifestHeads);
  const probeIdentity = (await probe.query<Identity>(IDENTITY)).rows[0];
  const visible = (await probe.query<HeadRow>(HEADS, [tenants])).rows;
  const originalOrderReplay = (await probe.query<{ seq: string; tenant: string }>(
    'select seq::text, tenant_id::text as tenant from audit_event where tenant_id = $1 order by seq desc limit 1', [input.tenantId])).rows[0];
  const qualifiedNumericOrder = (await probe.query<{ seq: string; tenant: string }>(
    'select seq::text, tenant_id::text as tenant from audit_event where tenant_id = $1 order by audit_event.seq desc limit 1', [input.tenantId])).rows[0];
  const projectedSeqType = (await probe.query<{ projected_type: string }>(
    `select pg_typeof(q.seq)::text as projected_type from
      (select seq::text from audit_event where tenant_id = $1 order by seq desc limit 1) q`, [input.tenantId])).rows[0]?.projected_type;
  const originalQueryPlan = (await probe.query(
    'explain (format json) select seq::text, tenant_id::text as tenant from audit_event where tenant_id = $1 order by seq desc limit 1', [input.tenantId])).rows;
  const observerIdentity = (await observer.query<Identity>(IDENTITY)).rows[0];
  if (!probeIdentity || !observerIdentity) throw new Error('diagnostic connection identity missing');
  const authoritative = (await observer.query<HeadRow>(HEADS, [tenants])).rows;
  const owners = (await observer.query<{ seq_owner: string | null; id_owner: string | null }>(
    `select pg_get_serial_sequence('public.audit_event', 'seq') as seq_owner,
            pg_get_serial_sequence('public.audit_event', 'id') as id_owner`)).rows[0];
  const objects = (await observer.query<{
    schema: string; name: string; oid: string; last_value: string | null; owned_table: string | null; owned_column: string | null;
  }>(`select n.nspname as schema, s.relname as name, s.oid::text as oid,
      p.last_value::text, d.refobjid::regclass::text as owned_table, a.attname as owned_column
    from pg_class s join pg_namespace n on n.oid = s.relnamespace
    join pg_sequences p on p.schemaname = n.nspname and p.sequencename = s.relname
    left join pg_depend d on d.classid = 'pg_class'::regclass and d.objid = s.oid
      and d.refclassid = 'pg_class'::regclass and d.deptype in ('a', 'i')
    left join pg_attribute a on a.attrelid = d.refobjid and a.attnum = d.refobjsubid
    where s.relkind = 'S' order by s.oid`)).rows;
  const account = (await observer.query<{ kind: string; roles: string[] }>(
    `select a.kind, array(select g.role::text from public.role_grant g
      where g.tenant_id = a.tenant_id and g.account_id = a.id order by g.role) as roles
    from public.account a where a.tenant_id = $1 and a.id = $2`,
    [input.tenantId, probeIdentity.account_function])).rows[0] ?? null;
  const sessions = (await observer.query<{
    pid: number; database: string; role: string; state: string; xact_start: string | null;
    backend_start: string; wait_event_type: string | null; wait_event: string | null;
  }>(`select pid, datname as database, usename as role, state, xact_start::text,
      backend_start::text, wait_event_type, wait_event from pg_stat_activity
    where backend_type = 'client backend' order by datname, pid`)).rows;
  const roleAttributes = (await observer.query<{
    oid: string; name: string; superuser: boolean; bypassrls: boolean; login: boolean; inherit: boolean;
  }>(`select oid::text, rolname as name, rolsuper as superuser, rolbypassrls as bypassrls,
      rolcanlogin as login, rolinherit as inherit from pg_roles
    where rolname like 'ios_%' or rolname = current_user order by rolname`)).rows;
  const clusterEndpoint = (await observer.query(
    'select inet_server_addr()::text as server_address, inet_server_port() as server_port, pg_postmaster_start_time()::text as postmaster_start')).rows[0];
  const transactionLocks = (await observer.query(`select pid, locktype, mode, granted,
      relation::text, virtualxid, transactionid::text, classid::text, objid::text, objsubid
    from pg_locks where pid = any($1::int[]) order by pid, locktype, mode`, [
    [probeIdentity.pid, observerIdentity.pid],
  ])).rows;
  return {
    version: 1,
    phase: 'probe_uncommitted_before_commit',
    startedAt,
    completedAt: new Date().toISOString(),
    scratchDatabase: probeIdentity.database,
    tenantId: input.tenantId,
    manifestHeadSeq: input.manifestHeads[input.tenantId] ?? null,
    restoredHeadSeq: input.restoredHeads[input.tenantId] ?? null,
    expectationArgumentSeq: input.expectedSeq,
    expectedNextSeq: input.expectedSeq + 1,
    probeInsert: { returnedSeq: Number(input.returned.seq), id: input.returned.id,
      tenantId: input.returned.tenant_id, actorId: input.returned.actor_id },
    originalVisibleLatest: input.existingVisibleLatest,
    orderingObservation: { originalOrderReplay, qualifiedNumericOrder, projectedSeqType, originalQueryPlan },
    probeConnectionBeforeCommit: probeIdentity,
    observerConnection: observerIdentity,
    actorVisibleBeforeCommit: { includesOwnUncommittedProbeIfRlsPermits: true, perTenant: perTenant(tenants, visible) },
    authoritativeCommittedPreProbe: { excludesUncommittedProbe: true, directTable: 'public.audit_event',
      privilegedObserverConfirmed: observerIdentity.role_superuser || observerIdentity.role_bypassrls,
      perTenant: perTenant(tenants, authoritative) },
    sequenceCatalog: {
      auditEventSeqOwner: owners?.seq_owner ?? null,
      auditEventIdOwner: owners?.id_owner ?? null,
      auditEventOwnedObjects: objects.filter((s) => ['audit_event', 'public.audit_event'].includes(s.owned_table ?? '')).map((s) => ({ schema: s.schema, name: s.name, oid: s.oid,
        lastValue: s.last_value, ownedTable: s.owned_table, ownedColumn: s.owned_column })),
      allDatabaseSequenceObjects: objects.map((s) => ({ schema: s.schema, name: s.name, oid: s.oid,
        lastValue: s.last_value, ownedTable: s.owned_table, ownedColumn: s.owned_column })),
    },
    selectedSyntheticAccount: account,
    clusterSessionsAtCapture: sessions,
    sharedRoleAttributesAtCapture: roleAttributes,
    clusterEndpoint,
    probeAndObserverLocksAtCapture: transactionLocks,
  };
}
