import { describe, expect, it, vi } from 'vitest';
import type pg from 'pg';
import { captureRestoreProbe } from './restore-probe-diagnostics.js';

const TENANT = '00000000-0000-4000-8000-00000000d11a';
const OTHER = '00000000-0000-4000-8000-00000000d11b';
const ACCOUNT = '00000000-0000-4000-8000-000000000001';

/** Unit observation fixtures; these are not genuine reproduction or restore evidence. */
const reader = (authoritative: boolean): Pick<pg.Client, 'query'> => ({
  query: vi.fn(async (sql: string) => {
    if (sql.includes('pg_get_serial_sequence')) return { rows: [{ seq_owner: null, id_owner: 'public.audit_event_id_seq' }] };
    if (sql.includes('pg_sequences')) return { rows: [
      { schema: 'public', name: 'audit_event_id_seq', oid: '42', last_value: '99', owned_table: 'public.audit_event', owned_column: 'id' },
      { schema: 'public', name: 'unowned_unit_fixture', oid: '43', last_value: '17', owned_table: null, owned_column: null },
    ] };
    if (sql.includes('pg_stat_activity')) return { rows: [] };
    if (sql.includes('rolcanlogin')) return { rows: [] };
    if (sql.includes('inet_server_addr')) return { rows: [{ server_address: '127.0.0.1', server_port: 5432 }] };
    if (sql.includes('pg_locks')) return { rows: [] };
    if (sql.includes('from public.account')) return { rows: [{ kind: 'student', roles: [] }] };
    if (sql.startsWith('explain')) return { rows: [{ 'QUERY PLAN': [{ Plan: { 'Sort Key': ['((seq)::text) DESC'] } }] }] };
    if (sql.includes('pg_typeof')) return { rows: [{ projected_type: 'text' }] };
    if (sql.includes('order by audit_event.seq')) return { rows: [{ seq: '99', tenant: TENANT }] };
    if (sql.includes('order by seq desc')) return { rows: [{ seq: '40', tenant: TENANT }] };
    if (sql.includes('group by tenant_id')) return {
      rows: authoritative
        ? [{ tenant_id: TENANT, count: '98', max_seq: '98' }, { tenant_id: OTHER, count: '20', max_seq: '20' }]
        : [{ tenant_id: TENANT, count: '40', max_seq: '40' }],
    };
    if (sql.includes('current_database()')) return { rows: [{ database: 'ios_drill_unit_observation', role: authoritative ? 'postgres' : 'ios_app', session_user: authoritative ? 'postgres' : 'ios_app', pid: authoritative ? 2 : 1, tenant_setting: TENANT, actor_setting: null, account_setting: ACCOUNT, tenant_function: TENANT, account_function: ACCOUNT, snapshot: '10:20:', xid: '15', role_superuser: authoritative, role_bypassrls: false }] };
    throw new Error(`Unexpected diagnostic query: ${sql}`);
  }),
}) as unknown as Pick<pg.Client, 'query'>;

describe('B0-F02 observation-only pre-commit capture', () => {
  it('keeps manifest, restored, expected, returned and actor-visible numbers distinct without inventing a seq object', async () => {
    const probe = reader(false);
    const observer = reader(true);
    const capture = await captureRestoreProbe(probe, observer, {
      tenantId: TENANT,
      manifestHeads: { [TENANT]: 98, [OTHER]: 20 },
      restoredHeads: { [TENANT]: 98, [OTHER]: 20 },
      expectedSeq: 98,
      returned: { seq: '99', id: '99', tenant_id: TENANT, actor_id: ACCOUNT },
      existingVisibleLatest: { seq: '40', tenant: TENANT },
    });
    expect(capture.phase).toBe('probe_uncommitted_before_commit');
    expect(capture.manifestHeadSeq).toBe(98);
    expect(capture.restoredHeadSeq).toBe(98);
    expect(capture.expectedNextSeq).toBe(99);
    expect(capture.probeInsert.returnedSeq).toBe(99);
    expect(capture.actorVisibleBeforeCommit.perTenant[TENANT]).toEqual({ count: 40, maxSeq: 40 });
    expect(capture.actorVisibleBeforeCommit.perTenant[OTHER]).toEqual({ count: 0, maxSeq: null });
    expect(capture.authoritativeCommittedPreProbe.perTenant[TENANT]).toEqual({ count: 98, maxSeq: 98 });
    expect(capture.sequenceCatalog.auditEventSeqOwner).toBeNull();
    expect(capture.sequenceCatalog.auditEventOwnedObjects[0]?.ownedColumn).toBe('id');
    expect(capture.sequenceCatalog.auditEventOwnedObjects[0]?.lastValue).toBe('99');
    expect(capture.sequenceCatalog.allDatabaseSequenceObjects[1]?.ownedColumn).toBeNull();
    expect(capture.authoritativeCommittedPreProbe.privilegedObserverConfirmed).toBe(true);
    expect(capture.orderingObservation.projectedSeqType).toBe('text');
    expect(capture.orderingObservation.qualifiedNumericOrder?.seq).toBe('99');
    expect(capture.probeConnectionBeforeCommit.actor_setting).toBeNull();
    expect(capture.probeConnectionBeforeCommit.account_setting).toBe(ACCOUNT);
    for (const connection of [probe, observer]) {
      const calls = vi.mocked(connection.query).mock.calls;
      expect(calls.some(([sql]) => /^(commit|rollback|insert|update|delete|grant|alter)\b/i.test(String(sql).trim()))).toBe(false);
    }
  });
});
