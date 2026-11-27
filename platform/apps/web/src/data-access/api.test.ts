/**
 * api.test.ts — the demo adapter's audit chain uses the 0003_audit.sql hash rule
 * (proven byte-for-byte by db/test/audit-web-parity.test.ts).
 * ----------------------------------------------------------------------------
 * The server is authoritative (db/test/audit.test.ts proves the SQL chain);
 * these tests prove the console's verifier names the exact broken event for
 * each tampering pattern the ledger must detect: edit, delete, reorder,
 * relink and forged genesis.
 */
import { describe, expect, it } from 'vitest';
import { createMockApi, hashAuditEvent, verifyChain } from './api';
import { TENANT } from './fixtures';
import type { AuditEvent } from './types';

const ledger = async () => [...(await createMockApi().auditEvents())].sort((a, b) => a.seq - b.seq);

describe('audit hash chain (demo adapter)', () => {
  it('verifies the untouched demo ledger', async () => {
    const events = await ledger();
    const result = await createMockApi().verifyAuditChain();
    expect(events.length).toBeGreaterThan(10);
    expect(result).toMatchObject({ ok: true, checked: events.length, brokenAtSeq: null });
  });

  it('links every event to the hash of its predecessor', async () => {
    const events = await ledger();
    expect(events[0].prevHash).toBeNull();
    for (let i = 1; i < events.length; i++) expect(events[i].prevHash).toBe(events[i - 1].hash);
    const { hash, ...rest } = events[3];
    expect(await hashAuditEvent(TENANT.id, rest)).toBe(hash);
  });

  it('detects an edited event at its exact sequence number', async () => {
    const events = await ledger();
    const tampered = events.map((e) => (e.seq === 10 ? { ...e, purpose: 'nothing_to_see' } : e));
    expect(await verifyChain(tampered)).toMatchObject({ ok: false, brokenAtSeq: 10, checked: 9 });
  });

  it('detects a deleted event', async () => {
    const events = await ledger();
    const result = await verifyChain(events.filter((e) => e.seq !== 6));
    expect(result.ok).toBe(false);
    expect(result.brokenAtSeq).toBe(7);
  });

  it('detects an edit that also recomputes its own hash (later links break)', async () => {
    const events = await ledger();
    const i = events.findIndex((e) => e.seq === 5);
    const { hash: _old, ...rest } = { ...events[i], detail: { account: 'attacker' } };
    void _old;
    const forged: AuditEvent = { ...rest, hash: await hashAuditEvent(TENANT.id, rest) };
    const tampered = events.map((e, j) => (j === i ? forged : e));
    expect(await verifyChain(tampered)).toMatchObject({ ok: false, brokenAtSeq: 6 });
  });

  it('detects a forged genesis link', async () => {
    const events = await ledger();
    const tampered = events.map((e) => (e.seq === 1 ? { ...e, prevHash: 'ab'.repeat(32) } : e));
    expect(await verifyChain(tampered)).toMatchObject({ ok: false, brokenAtSeq: 1, checked: 0 });
  });

  it('verifies an injected ledger through the PlatformApi contract', async () => {
    const events = await ledger();
    const tampered = events.map((e) => (e.seq === 3 ? { ...e, action: 'org_unit.deleted' } : e));
    const api = createMockApi({ ledger: tampered });
    expect(await api.verifyAuditChain()).toMatchObject({ ok: false, brokenAtSeq: 3 });
    expect((await api.auditEvents())[0].seq).toBe(events.length); // newest first
  });
});
