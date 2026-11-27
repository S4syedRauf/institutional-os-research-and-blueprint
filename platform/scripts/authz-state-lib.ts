/**
 * scripts/authz-state-lib.ts — authorization-state reconciliation (ADR-0013, task T-1.5).
 *
 * The ledger records what the application did. It cannot see what a superuser does with psql. Migration 0010 puts
 * an AFTER trigger on the six access-deciding tables (role_grant, relationship, account, person, tenant_idp,
 * org_unit) so every row change is appended to the SAME hash chain, and adds the SQL functions this file drives.
 *
 * Everything here connects as a superuser and immediately drops to `ios_anchor`, the role that can execute the
 * reconciliation functions and read no table directly. If a future change grants ios_anchor a table privilege, the
 * schema fingerprint changes and the anchor reports it.
 *
 * The comparison is of RAW ROWS, not effective access: an effective check would ask "who can read what" and would
 * silently absorb a grant that is currently outside its validity window.
 */
import pg from 'pg';
import { schemaFingerprintFor } from './anchor-lib.js';

/** Bumped only when the canonical form changes. Stored in every result and every manifest. */
export const AUTHZ_DIGEST_VERSION = 1 as const;

export interface AuthzDiffRow { kind: string; tbl: string; rowId: string }
export interface AuthzUnattributed { seq: number; tbl: string; rowId: string; action: string; occurredAt: string }

export interface TenantReconciliation {
  tenantId: string;
  headSeq: number;
  rows: number;
  /** Digest of the live tables, computed with the head seq in the same snapshot. */
  digest: string;
  /** Digest of the state the ledger implies at headSeq. Equal to `digest` unless something is wrong. */
  replayDigest: string;
  diffs: AuthzDiffRow[];
  diffCounts: Record<string, number>;
  unattributed: AuthzUnattributed[];
  status: 'ok' | 'failed';
}

export interface ReconcileResult {
  ok: boolean;
  checkedAt: string;
  digestVersion: typeof AUTHZ_DIGEST_VERSION;
  schemaFingerprint: string;
  tenants: TenantReconciliation[];
  failures: string[];
  timings: { tenantsMs: number; fingerprintMs: number; totalMs: number };
}

export interface ReconcileOptions {
  databaseUrl: string;
  /** One tenant, or every tenant when omitted. */
  tenantId?: string;
  /** Cap on reported diffs per tenant, so a mass edit cannot produce a 100 MB report. Counts are always exact. */
  maxDiffsPerTenant?: number;
  /** Cap on reported unattributed events per tenant. */
  maxUnattributedPerTenant?: number;
  now?: Date;
}

interface Q<T> { rows: T[] }

const DEFAULT_MAX_DIFFS = 50;
const DEFAULT_MAX_UNATTRIBUTED = 20;

async function withAnchor<T>(databaseUrl: string, fn: (c: pg.Client) => Promise<T>): Promise<T> {
  const client = new pg.Client({ connectionString: databaseUrl, connectionTimeoutMillis: 10_000 });
  await client.connect();
  try {
    await client.query('set role ios_anchor');
    return await fn(client);
  } finally {
    await client.query('reset role').catch(() => undefined);
    await client.end();
  }
}

/**
 * Reconcile one or every tenant: replay the row-change events to the head, compare with the live tables, and
 * report unattributed changes. A finding of any kind makes `ok` false — this is a gate, not a dashboard.
 */
export async function reconcileAuthzState(opts: ReconcileOptions): Promise<ReconcileResult> {
  const started = Date.now();
  const maxDiffs = opts.maxDiffsPerTenant ?? DEFAULT_MAX_DIFFS;
  const maxUnattributed = opts.maxUnattributedPerTenant ?? DEFAULT_MAX_UNATTRIBUTED;
  const failures: string[] = [];

  const { tenants, fingerprint, tenantsMs, fingerprintMs } = await withAnchor(opts.databaseUrl, async (c) => {
    const t0 = Date.now();
    const list = opts.tenantId
      ? [{ tenant_id: opts.tenantId }]
      : (await c.query<{ tenant_id: string }>('select tenant_id::text from app.authz_tenants()')).rows;
    const t1 = Date.now();
    const fp = (await c.query<{ fp: string }>('select app.schema_fingerprint() as fp')).rows[0]!.fp;
    const t2 = Date.now();
    const out: TenantReconciliation[] = [];
    for (const t of list) {
      const tenantId = t.tenant_id;
      // One statement, one snapshot: the head sequence and the state it describes cannot skew.
      const live = (await c.query<{ head_seq: string; digest: string; row_count: string }>(
        'select head_seq::text, digest, row_count::text from app.authz_state_digest($1)', [tenantId])).rows[0]!;
      const replay = (await c.query<{ digest: string; row_count: string }>(
        'select digest, row_count::text from app.authz_replay_digest($1, $2)', [tenantId, Number(live.head_seq)])).rows[0]!;
      const diffs = (await c.query<{ kind: string; tbl: string; row_id: string }>(
        'select kind, tbl, row_id from app.authz_state_diff($1) order by kind, tbl, row_id', [tenantId])).rows;
      const unattributed = (await c.query<{ seq: string; tbl: string; row_id: string; action: string; occurred_at: Date }>(
        'select seq::text, tbl, row_id, action, occurred_at from app.authz_unattributed($1) order by seq', [tenantId])).rows;

      const counts: Record<string, number> = {};
      for (const d of diffs) counts[d.kind] = (counts[d.kind] ?? 0) + 1;

      const tenant: TenantReconciliation = {
        tenantId,
        headSeq: Number(live.head_seq),
        rows: Number(live.row_count),
        digest: live.digest,
        replayDigest: replay.digest,
        diffs: diffs.slice(0, maxDiffs).map((d) => ({ kind: d.kind, tbl: d.tbl, rowId: d.row_id })),
        diffCounts: counts,
        unattributed: unattributed.slice(0, maxUnattributed).map((u) => ({
          seq: Number(u.seq), tbl: u.tbl, rowId: u.row_id, action: u.action,
          occurredAt: new Date(u.occurred_at).toISOString(),
        })),
        status: 'ok',
      };

      for (const [kind, n] of Object.entries(counts)) failures.push(`${kind}:${tenantId}:${n}`);
      if (unattributed.length) failures.push(`unattributed_change:${tenantId}:${unattributed.length}`);
      // The two digests must agree at head: the live tables and the state the ledger implies are the same claim
      // measured twice, and a disagreement means one of the two is not what it says.
      if (live.digest !== replay.digest) failures.push(`digest_mismatch:${tenantId}`);
      if (Number(live.row_count) !== Number(replay.row_count)) failures.push(`row_count_mismatch:${tenantId}`);
      tenant.status = failures.some((f) => f.includes(tenantId)) ? 'failed' : 'ok';
      out.push(tenant);
    }
    return { tenants: out, fingerprint: fp, tenantsMs: t1 - t0, fingerprintMs: t2 - t1 };
  });

  return {
    ok: failures.length === 0,
    checkedAt: (opts.now ?? new Date()).toISOString(),
    digestVersion: AUTHZ_DIGEST_VERSION,
    schemaFingerprint: fingerprint,
    tenants,
    failures,
    timings: { tenantsMs, fingerprintMs, totalMs: Date.now() - started },
  };
}

export interface VerifyDigestOptions {
  databaseUrl: string;
  tenantId: string;
  /** The sequence number the manifest anchored. */
  seq: number;
  /** The digest the manifest claims. */
  digest: string;
  expectedFingerprint?: string;
  /** The algorithm the manifest's fingerprint was produced with. Absent means 1 (a pre-0013 manifest). */
  expectedFingerprintVersion?: 1 | 2;
}

/**
 * The verifier's half of the anchor check: replay the ledger to the ANCHORED seq and compare with the anchored
 * digest. Deliberately not the live tables — those legitimately move after an anchor, and the anchored digest
 * describes the state at the anchored seq and nothing else.
 */
export async function verifyAnchoredAuthzDigest(opts: VerifyDigestOptions): Promise<{ ok: boolean; failures: string[]; replayDigest: string }> {
  const version: 1 | 2 = opts.expectedFingerprintVersion ?? 1;
  const { digest, fingerprint } = await withAnchor(opts.databaseUrl, async (c) => {
    const d = (await c.query<{ digest: string }>('select digest from app.authz_replay_digest($1, $2)', [opts.tenantId, opts.seq])).rows[0]!.digest;
    // The fingerprint is computed with the algorithm the manifest claims, not whichever one this database prefers:
    // otherwise every pre-0013 manifest would report a mismatch that means nothing.
    const f = await schemaFingerprintFor(c, version);
    return { digest: d, fingerprint: f ?? '' };
  });
  const failures: string[] = [];
  if (digest !== opts.digest) failures.push(`authz_state_mismatch:${opts.tenantId}:${opts.seq}`);
  if (opts.expectedFingerprint && opts.expectedFingerprint !== fingerprint) {
    failures.push(`schema_fingerprint_mismatch:v${version}:manifest=${opts.expectedFingerprint.slice(0, 12)}:db=${fingerprint.slice(0, 12)}`);
  }
  return { ok: failures.length === 0, failures, replayDigest: digest };
}

/** The digest of the live tables plus the head seq and the schema fingerprint: what the producer files. */
export async function liveAuthzState(databaseUrl: string, tenantId: string): Promise<{ seq: number; digest: string; rows: number; fingerprint: string }> {
  return withAnchor(databaseUrl, async (c) => {
    const r = (await c.query<{ head_seq: string; digest: string; row_count: string }>(
      'select head_seq::text, digest, row_count::text from app.authz_state_digest($1)', [tenantId])).rows[0]!;
    const fp = (await c.query<{ fp: string }>('select app.schema_fingerprint() as fp')).rows[0]!.fp;
    return { seq: Number(r.head_seq), digest: r.digest, rows: Number(r.row_count), fingerprint: fp };
  });
}

export type { Q as _QueryResult };
