/** contract.test.ts — the demo adapter meets the shared PlatformApi contract, and the contract itself rejects bad adapters. */
import { describe, expect, it } from 'vitest';
import { createMockApi } from './api';
import { assertPlatformContract } from './contract';

describe('assertPlatformContract', () => {
  it('the demo adapter satisfies the same contract the live adapter must', async () => {
    await assertPlatformContract(createMockApi(), { canAudit: true });
  });
  it('rejects an adapter that leaks a restricted birth date', async () => {
    const api = createMockApi();
    const bad = { ...api, mode: 'live' as const, people: async () => (await api.people()).map((p) => ({ ...p, dateOfBirth: '2015-01-01' })) };
    await expect(assertPlatformContract(bad, { canAudit: false })).rejects.toThrow(/dateOfBirth/);
  });
  it('rejects an unknown role and a malformed audit hash', async () => {
    const api = createMockApi();
    const badRole = { ...api, grants: async () => (await api.grants()).map((g) => ({ ...g, role: 'root' as never })) };
    await expect(assertPlatformContract(badRole, { canAudit: false })).rejects.toThrow(/grant.role/);
    const badHash = { ...api, auditEvents: async () => (await api.auditEvents()).map((e) => ({ ...e, hash: 'xyz' })) };
    await expect(assertPlatformContract(badHash, { canAudit: true })).rejects.toThrow(/audit.hash/);
  });
});
