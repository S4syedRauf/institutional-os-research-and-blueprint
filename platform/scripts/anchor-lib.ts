/**
 * scripts/anchor-lib.ts — the audit anchor (T-1.4, ADR-0012).
 *
 * The hash chain detects a rewrite by anyone who cannot recompute every later hash. A database superuser
 * can. So once an hour the head of every tenant's chain is written to a SIGNED manifest and published
 * somewhere the database cannot write: any later rewrite has to disagree with a statement that already
 * exists outside the database.
 *
 * Everything here is deliberately small and boring:
 *   - the manifest is plain JSON, signed over a canonical form (sorted keys, no whitespace),
 *   - the signature is Ed25519 from node:crypto (no dependency),
 *   - the publisher is an interface with one method; the only implementation is a local directory that
 *     refuses to overwrite an existing key (append-only by construction),
 *   - the manifests chain to each other by the sha256 of the previous FILE, so deleting or reordering one
 *     is visible.
 *
 * What this does NOT do is in ADR-0012 §"What is NOT detected". Read it before trusting a green run.
 */
import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, sign, verify } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import pg from 'pg';

/**
 * v2 (T-1.5, ADR-0013) adds the authorization-state digest per tenant and the schema fingerprint. v1 manifests
 * remain valid and verifiable — they simply carry no state claim, and the verifier says so instead of guessing.
 */
export const MANIFEST_VERSION = 2 as const;
/** Two missed hourly runs. Beyond this the honest answer is "we do not know", not "fine". */
export const STALENESS_LIMIT_MS = 2 * 60 * 60 * 1000;
export const MANIFEST_DIR = 'anchors';

export interface TenantHead {
  tenantId: string;
  seq: number;
  hash: string;
  /** v2: sha256 of the tenant's authorization tables at `seq` (ADR-0013). Absent in v1 manifests. */
  authzDigest?: string;
  /** v2: how many rows that digest covers. */
  authzRows?: number;
}
export interface ManifestBody {
  version: 1 | typeof MANIFEST_VERSION;
  generatedAt: string;
  keyId: string;
  prevManifestSha256: string | null;
  tenants: TenantHead[];
  /** v2: the schema the digest was computed against (policies, function bodies, triggers, role grants). */
  schemaFingerprint?: string;
  /**
   * Which algorithm produced `schemaFingerprint`. Absent means 1: a manifest written before migration 0013 is a v1
   * manifest and must be verified with the v1 algorithm, not silently compared against a v2 digest.
   */
  schemaFingerprintVersion?: 1 | 2;
}
/** Which fingerprint algorithm this database implements. A pre-0013 database is v1. */
export async function schemaFingerprintVersion(client: pg.Client): Promise<1 | 2> {
  try {
    const { rows } = await client.query<{ v: number }>('select app.schema_fingerprint_version() as v');
    return rows[0]?.v === 2 ? 2 : 1;
  } catch {
    return 1;
  }
}
/** The fingerprint computed with the algorithm the manifest claims, so a v1 manifest is checked as v1. */
export async function schemaFingerprintFor(client: pg.Client, version: 1 | 2): Promise<string | undefined> {
  const sql = version === 1 ? 'select app.schema_fingerprint_v1() as fp' : 'select app.schema_fingerprint() as fp';
  try {
    const { rows } = await client.query<{ fp: string }>(sql);
    return rows[0]?.fp;
  } catch {
    // A database that predates 0013 has no v1 function: there, app.schema_fingerprint() IS the v1 algorithm.
    if (version !== 1) return undefined;
    const { rows } = await client.query<{ fp: string }>('select app.schema_fingerprint() as fp');
    return rows[0]?.fp;
  }
}

export interface RollbackAck {
  /** The heads that were anchored before the loss. */
  from: TenantHead[];
  /** Why, in one line, and who approved it. Required: an unexplained rollback is an incident, not a formality. */
  reason: string;
  approvedBy: string;
  acknowledgedAt: string;
}
export interface Manifest extends ManifestBody { signature: string; rollback?: RollbackAck }

/** Deterministic JSON: keys sorted at every level, no whitespace. What gets signed, and nothing else. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(',')}}`;
}

export const sha256Hex = (data: Buffer | string): string => createHash('sha256').update(data).digest('hex');

export function signManifest(body: ManifestBody, privateKeyPem: string, rollback?: RollbackAck): Manifest {
  // The rollback acknowledgement is inside the signature: an unsigned acknowledgement would be worthless,
  // because the thing it defends against is someone with write access to the store.
  const signed = rollback ? { ...body, rollback } : body;
  const signature = sign(null, Buffer.from(canonicalJson(signed)), createPrivateKey(privateKeyPem)).toString('base64');
  return { ...signed, signature };
}

/** Verify a manifest's signature against the public key for its keyId. Unknown keyId = failure, never a skip. */
export function verifyManifestSignature(manifest: Manifest, publicKeysDir: string): { ok: boolean; reason?: string } {
  const path = join(publicKeysDir, `${manifest.keyId}.pub.pem`);
  if (!existsSync(path)) return { ok: false, reason: `unknown_key:${manifest.keyId}` };
  const { signature, ...body } = manifest;
  const ok = verify(null, Buffer.from(canonicalJson(body)), createPublicKey(readFileSync(path, 'utf8')), Buffer.from(signature, 'base64'));
  return ok ? { ok: true } : { ok: false, reason: 'signature_invalid' };
}

/** Ed25519 key pair as PEM. Used by the workflow (ephemeral) and by tests; never by a real deployment. */
/**
 * Which key ids may sign a rollback acknowledgement (ADR-0013 §5, the T-1.4 follow-up).
 *
 * The producer signs "here is where the chain ends, and I verified it". An acknowledgement signs "I accept that
 * history was lost" — a human decision. If the automated producer could sign it, a compromised producer host could
 * bless a truncation as routine, so the two are different keys and the verifier enforces it by allow-list.
 *
 * Fail closed: no file, or an empty file, authorises nothing.
 */
export function readRollbackKeyIds(publicKeysDir: string): string[] {
  const path = join(publicKeysDir, 'rollback-key-ids.txt');
  if (!existsSync(path)) return [];
  return readFileSync(path, 'utf8')
    .split('\n')
    .map((l) => l.replace(/#.*$/, '').trim())
    .filter(Boolean);
}

export function generateAnchorKeyPair(): { privateKeyPem: string; publicKeyPem: string } {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  return {
    privateKeyPem: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
    publicKeyPem: publicKey.export({ type: 'spki', format: 'pem' }).toString(),
  };
}

/**
 * Where manifests go. One method, because that is all a publisher should be able to do: put an object.
 * A production implementation must be an append-only store with a PutObject-only credential, separate from
 * backups (HARD GATE 2). This interface deliberately cannot delete or list-then-overwrite.
 */
export interface Publisher {
  put(key: string, bytes: Buffer): Promise<void>;
  get(key: string): Promise<Buffer>;
  list(prefix: string): Promise<string[]>;
}

export class LocalDirectoryPublisher implements Publisher {
  constructor(private readonly root: string) {}

  async put(key: string, bytes: Buffer): Promise<void> {
    const path = join(this.root, key);
    mkdirSync(join(this.root, MANIFEST_DIR), { recursive: true });
    // Append-only by construction: a manifest that already exists is never replaced, including a wrong one
    // (ADR-0012: a mistake is followed by a correcting manifest, never rewritten).
    if (existsSync(path)) throw new Error(`anchor store is append-only: ${key} already exists`);
    writeFileSync(path, bytes, { flag: 'wx' });
  }

  async get(key: string): Promise<Buffer> {
    return readFileSync(join(this.root, key));
  }

  async list(prefix: string): Promise<string[]> {
    const dir = join(this.root, MANIFEST_DIR);
    if (!existsSync(dir)) return [];
    return readdirSync(dir).filter((f) => f.startsWith(prefix)).sort().map((f) => `${MANIFEST_DIR}/${f}`);
  }
}

/** The manifests in the store, oldest first (the key is time-ordered), with their file hashes. */
export async function readManifests(store: Publisher): Promise<{ key: string; bytes: Buffer; sha256: string; manifest: Manifest }[]> {
  const keys = await store.list('');
  const out = [];
  for (const key of keys) {
    const bytes = await store.get(key);
    out.push({ key, bytes, sha256: sha256Hex(bytes), manifest: JSON.parse(bytes.toString('utf8')) as Manifest });
  }
  return out;
}

export interface ProduceOptions {
  databaseUrl: string;
  store: Publisher;
  privateKeyPem: string;
  keyId: string;
  now?: Date;
  /**
   * Walk every tenant from genesis instead of from the anchored row. The daily schedule does this; the
   * hourly one must not, or the cost is O(all audit rows) every hour.
   */
  fullWalk?: boolean;
  /**
   * Set false only for a database migrated before 0010 (no authz functions): the manifest is then a v2 manifest
   * with no state claim, which the verifier reports rather than accepts silently. Production never sets it.
   */
  authzState?: boolean;
}
export interface ProduceResult {
  ok: boolean;
  key?: string;
  manifest?: Manifest;
  heads: TenantHead[];
  verified: { tenantId: string; fromSeq: number; toSeq: number }[];
  failures: string[];
  timings: { readHeadsMs: number; verifyMs: number; authzMs: number; totalMs: number };
}

/**
 * Read the heads as ios_anchor, verify every chain INCREMENTALLY from the previous manifest, and only then
 * sign. A producer that signs a broken chain is worse than no producer: it publishes a lie with a valid
 * signature. So a failure here writes nothing and exits non-zero.
 */
export async function produceAnchor(opts: ProduceOptions): Promise<ProduceResult> {
  const started = Date.now();
  const failures: string[] = [];
  const now = opts.now ?? new Date();
  const existing = await readManifests(opts.store);
  const previous = existing.at(-1);

  const client = new pg.Client({ connectionString: opts.databaseUrl, connectionTimeoutMillis: 10_000 });
  await client.connect();
  let heads: TenantHead[];
  const verified: ProduceResult['verified'] = [];
  let readHeadsMs: number;
  let verifyMs: number;
  let authzMs = 0;
  /** The fingerprint and the algorithm that produced it, read once, carried together. */
  let fingerprintClaim: { fp: string; version: 1 | 2 } | undefined;
  try {
    // The producer is not the API and not a superuser session doing DML: it drops to ios_anchor, which can
    // execute three functions and read nothing else.
    await client.query('set role ios_anchor');
    const t0 = Date.now();
    const { rows } = await client.query<{ tenant_id: string; seq: string; hash: string }>(
      'select tenant_id::text, seq::text, encode(hash, \'hex\') as hash from app.audit_heads()');
    heads = rows.map((r) => ({ tenantId: r.tenant_id, seq: Number(r.seq), hash: r.hash }));
    readHeadsMs = Date.now() - t0;

    const t1 = Date.now();
    for (const head of heads) {
      const prev = previous?.manifest.tenants.find((t) => t.tenantId === head.tenantId);
      const fromSeq = prev?.seq ?? 0;
      const fromHash = prev?.hash ?? '';
      if (head.seq < fromSeq) {
        // The chain cannot shrink without an acknowledgement. A head behind the anchor is either a restore
        // or a truncation attack, and they look identical (ADR-0012 §Restore and rollback). An acknowledged
        // rollback publishes the restored heads as its own manifest, so by the time we get here `prev` is
        // the restored head and this branch does not fire; reaching it means nobody acknowledged anything.
        failures.push(`head_behind_anchor:${head.tenantId}:anchor=${fromSeq}:db=${head.seq}`);
        continue;
      }
      // Hourly: start AT the anchored seq, inclusive — re-derive that row's hash from its content and the
      // prev_hash it stores, require it to equal the anchored hash, then walk forward. This is what keeps
      // the head-row protection without paying for a genesis walk every hour.
      // Daily (--full-walk): from genesis, which re-derives every row.
      const { rows: v } = opts.fullWalk
        ? await client.query<{ broken: string | null }>(
            "select app.verify_audit_from_head($1, 0, '\\x'::bytea)::text as broken", [head.tenantId])
        : await client.query<{ broken: string | null }>(
            'select app.verify_audit_from_head($1, $2, decode($3, \'hex\'))::text as broken',
            [head.tenantId, fromSeq, fromHash]);
      const broken = v[0]?.broken ? Number(v[0].broken) : null;
      if (broken !== null) {
        failures.push(`audit_chain_broken:${head.tenantId}:${broken}`);
        continue;
      }
      verified.push({ tenantId: head.tenantId, fromSeq, toSeq: head.seq });
    }
    verifyMs = Date.now() - t1;

    // v2 (ADR-0013): file the authorization state each head describes. Computed in one statement per tenant, so the
    // digest and the seq it is filed under cannot skew, and read through ios_anchor like everything else here.
    if (opts.authzState !== false) {
      const t2 = Date.now();
      for (const head of heads) {
        const { rows } = await client.query<{ head_seq: string; digest: string; row_count: string }>(
          'select head_seq::text, digest, row_count::text from app.authz_state_digest($1)', [head.tenantId]);
        const r = rows[0];
        if (!r) { failures.push(`authz_digest_unavailable:${head.tenantId}`); continue; }
        if (Number(r.head_seq) !== head.seq) {
          // The state digest was taken from a different snapshot than the head: the anchor would file a claim about
          // one instant under the seq of another. Refuse rather than file a lie.
          failures.push(`authz_seq_skew:${head.tenantId}:head=${head.seq}:digest=${r.head_seq}`);
          continue;
        }
        head.authzDigest = r.digest;
        head.authzRows = Number(r.row_count);
      }
      const fp = await client.query<{ fp: string }>('select app.schema_fingerprint() as fp');
      const fpValue = fp.rows[0]?.fp;
      if (fpValue) fingerprintClaim = { fp: fpValue, version: await schemaFingerprintVersion(client) };
      else failures.push('schema_fingerprint_unavailable');
      authzMs = Date.now() - t2;
    }
  } finally {
    await client.query('reset role').catch(() => undefined);
    await client.end();
  }

  if (failures.length) {
    return { ok: false, heads, verified, failures, timings: { readHeadsMs, verifyMs, authzMs, totalMs: Date.now() - started } };
  }

  const body: ManifestBody = {
    version: MANIFEST_VERSION,
    generatedAt: now.toISOString(),
    keyId: opts.keyId,
    prevManifestSha256: previous?.sha256 ?? null,
    tenants: heads,
    ...(fingerprintClaim ? { schemaFingerprint: fingerprintClaim.fp, schemaFingerprintVersion: fingerprintClaim.version } : {}),
  };
  const manifest = signManifest(body, opts.privateKeyPem);
  const bytes = Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`);
  const key = `${MANIFEST_DIR}/${now.toISOString().replace(/[:.]/g, '-')}-${sha256Hex(bytes).slice(0, 16)}.json`;
  await opts.store.put(key, bytes);
  return { ok: true, key, manifest, heads, verified, failures, timings: { readHeadsMs, verifyMs, authzMs, totalMs: Date.now() - started } };
}

export interface AcknowledgeOptions {
  databaseUrl: string;
  store: Publisher;
  privateKeyPem: string;
  keyId: string;
  reason: string;
  approvedBy: string;
  now?: Date;
}
export interface AcknowledgeResult {
  ok: boolean;
  key?: string;
  manifest?: Manifest;
  rolledBack: { tenantId: string; fromSeq: number; toSeq: number }[];
  failures: string[];
}

/**
 * Publish a signed rollback acknowledgement: "the heads I anchored are gone on purpose, here is what is left,
 * and here is who says so." A restore looks exactly like a truncation (ADR-0012 §Restore and rollback), so the
 * operator has to say it out loud, in the store, before the restored database takes traffic. It is signed by
 * the same key and chains to the previous manifest like any other.
 *
 * It refuses when there is nothing to acknowledge (no previous manifest, or no tenant actually moved
 * backwards): an acknowledgement issued "just in case" would let a future truncation pass as routine.
 */
export async function acknowledgeRollback(opts: AcknowledgeOptions): Promise<AcknowledgeResult> {
  const now = opts.now ?? new Date();
  const existing = await readManifests(opts.store);
  const previous = existing.at(-1);
  if (!previous) return { ok: false, rolledBack: [], failures: ['no_previous_manifest:nothing to acknowledge'] };

  const client = new pg.Client({ connectionString: opts.databaseUrl, connectionTimeoutMillis: 10_000 });
  await client.connect();
  let heads: TenantHead[];
  /** The fingerprint and the algorithm that produced it, read once, carried together. */
  let fingerprintClaim: { fp: string; version: 1 | 2 } | undefined;
  try {
    await client.query('set role ios_anchor');
    const { rows } = await client.query<{ tenant_id: string; seq: string; hash: string }>(
      "select tenant_id::text, seq::text, encode(hash, 'hex') as hash from app.audit_heads()");
    heads = rows.map((r) => ({ tenantId: r.tenant_id, seq: Number(r.seq), hash: r.hash }));
    // The acknowledgement manifest is the latest manifest, so it carries the same v2 state claim as any other:
    // the state of the RESTORED database, at the restored head.
    for (const head of heads) {
      const { rows: d } = await client.query<{ head_seq: string; digest: string; row_count: string }>(
        'select head_seq::text, digest, row_count::text from app.authz_state_digest($1)', [head.tenantId]);
      const r = d[0];
      if (r && Number(r.head_seq) === head.seq) {
        head.authzDigest = r.digest;
        head.authzRows = Number(r.row_count);
      }
    }
    const fp = await client.query<{ fp: string }>('select app.schema_fingerprint() as fp');
    const fpValue = fp.rows[0]?.fp;
    if (fpValue) fingerprintClaim = { fp: fpValue, version: await schemaFingerprintVersion(client) };
  } finally {
    await client.query('reset role').catch(() => undefined);
    await client.end();
  }

  const rolledBack: AcknowledgeResult['rolledBack'] = [];
  for (const anchored of previous.manifest.tenants) {
    const current = heads.find((h) => h.tenantId === anchored.tenantId);
    if (!current) continue; // a vanished tenant is reported by the verifier, not acknowledged here
    if (current.seq < anchored.seq) rolledBack.push({ tenantId: anchored.tenantId, fromSeq: anchored.seq, toSeq: current.seq });
  }
  if (!rolledBack.length) {
    return { ok: false, rolledBack, failures: ['nothing_to_acknowledge:every tenant head is at or beyond its anchor'] };
  }

  const body: ManifestBody = {
    version: MANIFEST_VERSION,
    generatedAt: now.toISOString(),
    keyId: opts.keyId,
    prevManifestSha256: previous.sha256,
    tenants: heads,
    ...(fingerprintClaim ? { schemaFingerprint: fingerprintClaim.fp, schemaFingerprintVersion: fingerprintClaim.version } : {}),
  };
  const manifest = signManifest(body, opts.privateKeyPem, {
    from: previous.manifest.tenants,
    reason: opts.reason,
    approvedBy: opts.approvedBy,
    acknowledgedAt: now.toISOString(),
  });
  const bytes = Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`);
  const key = `${MANIFEST_DIR}/${now.toISOString().replace(/[:.]/g, '-')}-${sha256Hex(bytes).slice(0, 16)}.json`;
  await opts.store.put(key, bytes);
  return { ok: true, key, manifest, rolledBack, failures: [] };
}

export interface VerifyOptions {
  databaseUrl: string;
  store: Publisher;
  publicKeysDir: string;
  now?: Date;
  stalenessLimitMs?: number;
}
export interface VerifyResult {
  ok: boolean;
  manifests: number;
  latest?: { key: string; generatedAt: string; ageMs: number };
  tenants: { tenantId: string; anchoredSeq: number; dbSeq: number | null; status: string }[];
  failures: string[];
  /** Which fingerprint algorithm the latest manifest was verified with (1 or 2), so "verified" is never ambiguous. */
  fingerprintVersion?: 1 | 2;
}

/**
 * The verifier, run independently of the producer. Six checks, in the order that makes a failure easiest to
 * read: signature, manifest chain, the anchored row still having that hash, the chain from the anchor forward
 * to the head, staleness, and the set of tenants.
 */
export async function verifyAnchors(opts: VerifyOptions): Promise<VerifyResult> {
  const now = opts.now ?? new Date();
  const limit = opts.stalenessLimitMs ?? STALENESS_LIMIT_MS;
  const failures: string[] = [];
  let fingerprintVersionUsed: 1 | 2 | undefined;
  const manifests = await readManifests(opts.store);
  if (!manifests.length) {
    return { ok: false, manifests: 0, tenants: [], failures: ['no_anchor:the store holds no manifest'] };
  }

  // 1 + 2: signature, and the chain between manifests.
  let previousSha: string | null = null;
  const rollbackKeyIds = readRollbackKeyIds(opts.publicKeysDir);
  for (const m of manifests) {
    const sig = verifyManifestSignature(m.manifest, opts.publicKeysDir);
    if (!sig.ok) failures.push(`${sig.reason}:${m.key}`);
    if ((m.manifest.prevManifestSha256 ?? null) !== previousSha) failures.push(`manifest_chain_broken:${m.key}`);
    // The producer key must not be able to bless a truncation (ADR-0013 §5). A valid signature is not enough:
    // the key has to be authorised to make THIS claim, and that list is the offline acknowledgement key only.
    if (m.manifest.rollback && !rollbackKeyIds.includes(m.manifest.keyId)) {
      failures.push(`rollback_key_not_authorized:${m.manifest.keyId}:${m.key}`);
    }
    previousSha = m.sha256;
  }

  const latest = manifests.at(-1)!;
  const ageMs = now.getTime() - new Date(latest.manifest.generatedAt).getTime();
  // 5: staleness. An old anchor is not "fine"; it means the last hour(s) are unwitnessed.
  if (ageMs > limit) failures.push(`stale:latest=${latest.manifest.generatedAt}:ageMs=${ageMs}`);

  const client = new pg.Client({ connectionString: opts.databaseUrl, connectionTimeoutMillis: 10_000 });
  await client.connect();
  const tenants: VerifyResult['tenants'] = [];
  try {
    await client.query('set role ios_anchor');
    const { rows: headRows } = await client.query<{ tenant_id: string; seq: string }>(
      'select tenant_id::text, seq::text from app.audit_heads()');
    const dbHeads = new Map(headRows.map((r) => [r.tenant_id, Number(r.seq)]));

    for (const anchored of latest.manifest.tenants) {
      const dbSeq = dbHeads.get(anchored.tenantId) ?? null;
      if (dbSeq !== null && dbSeq < anchored.seq) {
        // The database holds less history than was anchored. Without a signed acknowledgement that is a
        // truncation attack; with one, the acknowledgement manifest is the latest manifest, so `anchored`
        // would already be the restored head and this branch could not fire. Reaching it = unacknowledged.
        failures.push(`head_behind_anchor:${anchored.tenantId}:anchored=${anchored.seq}:db=${dbSeq}`);
        tenants.push({ tenantId: anchored.tenantId, anchoredSeq: anchored.seq, dbSeq, status: 'behind' });
        continue;
      }
      if (dbSeq === null) {
        failures.push(`tenant_vanished:${anchored.tenantId}`);
        tenants.push({ tenantId: anchored.tenantId, anchoredSeq: anchored.seq, dbSeq, status: 'vanished' });
        continue;
      }
      // 3: the anchored row is still the row that was anchored (this is what a re-hashed rewrite breaks).
      const { rows: at } = await client.query<{ hash: string | null }>(
        "select encode(app.audit_hash_at($1, $2), 'hex') as hash", [anchored.tenantId, anchored.seq]);
      const actual = at[0]?.hash ?? null;
      if (actual === null) failures.push(`anchored_row_missing:${anchored.tenantId}:${anchored.seq}`);
      else if (actual !== anchored.hash) failures.push(`anchored_row_mismatch:${anchored.tenantId}:${anchored.seq}`);

      // 3b: the chain from GENESIS must still verify. The anchor proves the head's hash; it does not prove
      // that the head row's CONTENT still hashes to it, so an edit to the head row with the hash left alone
      // is caught only here. Verification is allowed to be O(n) even though production is incremental.
      const { rows: whole } = await client.query<{ broken: string | null }>(
        "select app.verify_audit_chain_from($1, 0, '\\x'::bytea)::text as broken", [anchored.tenantId]);
      if (whole[0]?.broken) failures.push(`chain_broken:${anchored.tenantId}:${whole[0].broken}`);

      // 4: the chain from the anchor forward to the current head must verify.
      const { rows: fwd } = await client.query<{ broken: string | null }>(
        "select app.verify_audit_chain_from($1, $2, decode($3, 'hex'))::text as broken",
        [anchored.tenantId, anchored.seq, anchored.hash]);
      if (fwd[0]?.broken) failures.push(`chain_broken_after_anchor:${anchored.tenantId}:${fwd[0].broken}`);

      // 3c (v2, ADR-0013): the authorization state at the anchored seq. Replayed from the ledger and compared with
      // what the manifest filed — NOT with the live tables, which legitimately move after an anchor.
      if (anchored.authzDigest) {
        const { rows: rp } = await client.query<{ digest: string }>(
          'select digest from app.authz_replay_digest($1, $2)', [anchored.tenantId, anchored.seq]);
        const replay = rp[0]?.digest ?? '';
        if (replay !== anchored.authzDigest) {
          failures.push(`authz_state_mismatch:${anchored.tenantId}:${anchored.seq}`);
        }
      } else if (latest.manifest.version >= 2) {
        // A v2 manifest that carries no state claim for a tenant is a gap, not a pass: say so.
        failures.push(`authz_state_absent:${anchored.tenantId}:${anchored.seq}`);
      }
      tenants.push({ tenantId: anchored.tenantId, anchoredSeq: anchored.seq, dbSeq, status: failures.some((f) => f.includes(anchored.tenantId)) ? 'failed' : 'ok' });
    }

    // 6: a tenant that exists now but has never been anchored is unwitnessed history.
    for (const tenantId of dbHeads.keys()) {
      if (!latest.manifest.tenants.some((t) => t.tenantId === tenantId)) failures.push(`tenant_missing:${tenantId}`);
    }

    // 7 (v2): the schema the digest was computed against must still be the schema in the database. A superuser who
    // disables the trigger to make a forged state reconcile changes this fingerprint.
    if (latest.manifest.schemaFingerprint) {
      // A manifest written before 0013 carries no version field: it is a v1 manifest, and comparing it against the
      // v2 digest would be a false alarm. Verify it with the algorithm that produced it, and say which one that was.
      const version: 1 | 2 = latest.manifest.schemaFingerprintVersion ?? 1;
      fingerprintVersionUsed = version;
      const dbFp = await schemaFingerprintFor(client, version);
      if (dbFp === undefined) {
        failures.push(`schema_fingerprint_unavailable:v${version}`);
      } else if (dbFp !== latest.manifest.schemaFingerprint) {
        failures.push(`schema_fingerprint_mismatch:v${version}:manifest=${latest.manifest.schemaFingerprint.slice(0, 12)}:db=${dbFp.slice(0, 12)}`);
      }
    }
  } finally {
    await client.query('reset role').catch(() => undefined);
    await client.end();
  }

  return {
    ok: failures.length === 0,
    manifests: manifests.length,
    latest: { key: latest.key, generatedAt: latest.manifest.generatedAt, ageMs },
    tenants,
    failures,
    ...(fingerprintVersionUsed ? { fingerprintVersion: fingerprintVersionUsed } : {}),
  };
}
