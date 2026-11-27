/**
 * audit-hash.ts — the hash rule of db/migrations/0003_audit.sql, in TypeScript.
 * ---------------------------------------------------------------------------
 * T-0.2 (audit disagreement "same SHA-256 hash rule"): this module reproduces
 *
 *   hash_n = sha256( hash_{n-1} || canonical(row_n) )
 *   canonical = tenant_id | seq | occurred_at(UTC, µs, 'Z') | actor or '-' | action
 *             | object_type | object_id or '-' | purpose or '-' | detail::text (jsonb)
 *
 * and is PROVEN equal to the database by db/test/audit-web-parity.test.ts, which
 * hashes rows the database wrote and compares the result with the stored hash.
 *
 * Known, deliberate limits (also asserted by that test):
 *   • `detail` must use string keys, strings, booleans, null, arrays, objects and
 *     integers. Non-integer numbers are rejected rather than risk a silent mismatch
 *     with PostgreSQL's numeric rendering.
 *   • The HTTP API serialises occurred_at with millisecond precision
 *     (apps/api/src/audit/audit.controller.ts), but the database hashes
 *     microseconds. So events received over HTTP CANNOT be re-hashed here; the
 *     server's app.verify_audit_chain is the only authority for live data.
 *     This client-side verifier is therefore for the demo ledger (millisecond
 *     timestamps, which pad to .xxx000 exactly) and for tests.
 * No React, no DOM: importable from the root Vitest suite.
 */
import type { AuditEvent, ChainVerification } from './types';

const enc = new TextEncoder();

/** PostgreSQL jsonb orders object keys by UTF-8 length, then bytewise. */
const compareKeys = (a: string, b: string): number => {
  const x = enc.encode(a);
  const y = enc.encode(b);
  if (x.length !== y.length) return x.length - y.length;
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
};

/** Renders a value exactly as `jsonb::text` does: ', ' and ': ' separators, sorted keys. */
export const jsonbText = (v: unknown): string => {
  if (v === null) return 'null';
  if (typeof v === 'string' || typeof v === 'boolean') return JSON.stringify(v);
  if (typeof v === 'number') {
    if (!Number.isSafeInteger(v)) throw new Error('jsonbText: only safe integers are supported (no floats)');
    return String(v);
  }
  if (Array.isArray(v)) return `[${v.map(jsonbText).join(', ')}]`;
  if (typeof v === 'object') {
    const keys = Object.keys(v as object).sort(compareKeys);
    return `{${keys.map((k) => `${JSON.stringify(k)}: ${jsonbText((v as Record<string, unknown>)[k])}`).join(', ')}}`;
  }
  throw new Error(`jsonbText: unsupported value of type ${typeof v}`);
};

/** 'YYYY-MM-DDTHH:MM:SS.uuuuuuZ' in UTC. Sub-millisecond digits are kept when the input has them. */
export const formatOccurredAt = (iso: string): string => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) throw new Error(`formatOccurredAt: invalid timestamp ${iso}`);
  const extra = /\.\d{3}(\d{1,3})\d*(?:Z|[+-]\d\d:?\d\d)$/.exec(iso)?.[1] ?? '';
  return d.toISOString().replace('Z', `${extra.padEnd(3, '0')}Z`);
};

export const canonicalAuditPayload = (tenantId: string, e: Omit<AuditEvent, 'hash'>): string =>
  [
    tenantId,
    String(e.seq),
    formatOccurredAt(e.occurredAt),
    e.actorId ?? '-',
    e.action,
    e.objectType,
    e.objectId ?? '-',
    e.purpose ?? '-',
    jsonbText(e.detail),
  ].join('|');

const fromHex = (hex: string): Uint8Array =>
  new Uint8Array((hex.match(/../g) ?? []).map((h) => Number.parseInt(h, 16)));
const toHex = (buf: ArrayBuffer): string =>
  Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');

/** hash = sha256(prev_hash bytes || canonical bytes); prev is empty for seq 1. */
export const hashAuditEvent = async (tenantId: string, e: Omit<AuditEvent, 'hash'>): Promise<string> => {
  const prev = e.prevHash ? fromHex(e.prevHash) : new Uint8Array();
  const body = enc.encode(canonicalAuditPayload(tenantId, e));
  const all = new Uint8Array(prev.length + body.length);
  all.set(prev, 0);
  all.set(body, prev.length);
  return toHex(await crypto.subtle.digest('SHA-256', all));
};

export const verifyChain = async (tenantId: string, events: AuditEvent[]): Promise<ChainVerification> => {
  let prev: string | null = null;
  for (const [i, e] of [...events].sort((a, b) => a.seq - b.seq).entries()) {
    const { hash, ...rest } = e;
    if (e.seq !== i + 1 || e.prevHash !== prev || (await hashAuditEvent(tenantId, rest)) !== hash) {
      return { ok: false, checked: i, brokenAtSeq: e.seq, verifiedAt: new Date().toISOString() };
    }
    prev = hash;
  }
  return { ok: true, checked: events.length, brokenAtSeq: null, verifiedAt: new Date().toISOString() };
};
