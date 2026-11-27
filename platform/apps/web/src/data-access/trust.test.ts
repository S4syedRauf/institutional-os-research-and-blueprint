/**
 * trust.test.ts — the console's trust checklist can only come from generated
 * test output (scripts/trust-report.ts); without it everything is "unverified".
 */
import { describe, expect, it } from 'vitest';
import { loadTrustReport, summariseTrust, type TrustReport } from './trust';

describe('trust checklist (generated, never hand-written)', () => {
  it('without a generated report nothing is proven', () => {
    const r = loadTrustReport({});
    expect(r.generatedAt).toBeNull();
    expect(summariseTrust(r.checks)).toMatchObject({ proven: 0, unverified: r.checks.length });
  });
  it('uses the generated report when present and counts each status', () => {
    const rep: TrustReport = { generatedAt: '2026-11-27T00:00:00Z', commit: 'abc', checks: [
      { id: 'a', title: 'A', proof: 'p', status: 'proven', reason: '' },
      { id: 'b', title: 'B', proof: 'p', status: 'failing', reason: '' },
      { id: 'c', title: 'C', proof: 'p', status: 'unverified', reason: '' },
    ] };
    expect(summariseTrust(loadTrustReport({ x: rep }).checks)).toEqual({ proven: 1, failing: 1, unverified: 1, total: 3 });
  });
  it('the source tree contains no hand-written passing status', async () => {
    const files = import.meta.glob(['../**/*.ts', '../**/*.tsx', '!../**/*.test.*', '!../generated/**'], { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;
    const offenders = Object.entries(files).filter(([, src]) => /status:\s*'passing'/.test(src)).map(([f]) => f);
    expect(offenders).toEqual([]);
  });
});
