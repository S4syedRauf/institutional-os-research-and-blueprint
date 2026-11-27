import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildReport, collectTests, evaluate, type Manifest, type TestRecord } from './trust-report.js';

const t = (file: string, fullName: string, status = 'passed'): TestRecord => ({ file, fullName, status });
const manifest: Manifest = {
  checks: [
    { id: 'a', title: 'A', proof: 'p', covers: [{ file: 'x.test.ts', title: 'alpha' }, { file: 'y.test.ts' }] },
    { id: 'b', title: 'B', proof: 'p', covers: [] },
  ],
};

describe('trust checklist generator', () => {
  it('a check with no covering test is "unverified", never proven', () => {
    expect(evaluate(manifest, [t('x.test.ts', 'alpha one'), t('y.test.ts', 'any')]).find((c) => c.id === 'b')).toMatchObject({ status: 'unverified' });
  });
  it('proven only when every selector matches and everything passes', () => {
    expect(evaluate(manifest, [t('x.test.ts', 'alpha one'), t('y.test.ts', 'any')])[0]).toMatchObject({ status: 'proven', matched: 2 });
  });
  it('a selector that matches nothing makes the check unverified, not proven', () => {
    expect(evaluate(manifest, [t('x.test.ts', 'alpha one')])[0]).toMatchObject({ status: 'unverified' });
    expect(evaluate(manifest, [t('x.test.ts', 'beta'), t('y.test.ts', 'any')])[0]).toMatchObject({ status: 'unverified' });
  });
  it('one failing covering test makes the check failing', () => {
    expect(evaluate(manifest, [t('x.test.ts', 'alpha one', 'failed'), t('y.test.ts', 'any')])[0]).toMatchObject({ status: 'failing', failed: 1 });
  });
  it('a skipped test does not count as passing', () => {
    expect(evaluate(manifest, [t('x.test.ts', 'alpha', 'skipped'), t('y.test.ts', 'any')])[0].status).toBe('failing');
  });
  it('with no test output at all, every check is unverified', () => {
    const r = buildReport(manifest, [], null);
    expect(r.totals).toEqual({ proven: 0, failing: 0, unverified: 2 });
  });
  it('reads the Vitest JSON shape and makes paths relative to the root', () => {
    const rec = collectTests({ testResults: [{ name: '/r/db/test/a.test.ts', assertionResults: [{ fullName: 'S does it', status: 'passed' }] }] }, '/r');
    expect(rec).toEqual([{ file: 'db/test/a.test.ts', fullName: 'S does it', status: 'passed' }]);
  });
  it('every selector in the committed manifest points at a file that exists', () => {
    const real = JSON.parse(readFileSync(resolve(import.meta.dirname, '../trust/checks.json'), 'utf8')) as Manifest;
    for (const c of real.checks) for (const s of c.covers) {
      expect(() => readFileSync(resolve(import.meta.dirname, '..', s.file)), `${c.id}: ${s.file}`).not.toThrow();
    }
  });
});
