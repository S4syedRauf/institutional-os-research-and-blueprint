import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildReport, metaMatchesGit, collectTests, evaluate, stabilise, type Manifest, type TestRecord } from './trust-report.js';
import { BROWSER_PROOFS, BROWSER_SPEC } from './browser-evidence.js';

const t = (file: string, fullName: string, status = 'passed'): TestRecord => ({ file, fullName, status });
const manifest: Manifest = {
  checks: [
    { id: 'a', title: 'A', proof: 'p', covers: [{ file: 'x.test.ts', title: 'alpha' }, { file: 'y.test.ts' }] },
    { id: 'b', title: 'B', proof: 'p', covers: [] },
  ],
};

describe('trust checklist generator', () => {
  it('live CI seeds its output from the committed report before regenerating and comparing', () => {
    const workflow = readFileSync(resolve(import.meta.dirname, '../../.github/workflows/platform-ci.yml'), 'utf8');
    const step = workflow.split('- name: "Trust report consumes the real browser run; browser-signin must be proven"')[1]!.split('- name:')[0]!;
    const seed = step.indexOf('cp apps/web/src/generated/trust-checks.json .reports/live-trust-checks.json');
    const generate = step.indexOf('pnpm exec tsx scripts/trust-report.ts');
    const compare = step.indexOf('git diff --exit-code -- apps/web/src/generated/trust-checks.json');
    expect(seed, 'seed genuine previous metadata, never invent or strip it').toBeGreaterThanOrEqual(0);
    expect(generate).toBeGreaterThan(seed);
    expect(compare).toBeGreaterThan(generate);
  });

  it('mocked browser selectors alone are unverified without live Playwright evidence', () => {
    const real = JSON.parse(readFileSync(resolve(import.meta.dirname, '../trust/checks.json'), 'utf8')) as Manifest;
    const browser = real.checks.find((c) => c.id === 'browser-signin');
    expect(browser).toBeDefined();
    const mocked = browser!.covers.map((s) => t(s.file, s.title ?? 'mocked browser assertion'));
    expect(buildReport(real, mocked, null).checks.find((c) => c.id === 'browser-signin')).toMatchObject({ status: 'unverified' });
  });

  it('counts live browser matches and failures instead of hiding them behind mocked counts', () => {
    const m: Manifest = { checks: [{ id: 'browser-signin', title: 'Browser', proof: 'p', covers: [{ file: 'x.test.ts' }] }] };
    const live = { status: 'failing' as const, reason: 'one live proof failed', evidence: BROWSER_PROOFS.map((title, index) => `${BROWSER_SPEC} > ${title} [${index === 0 ? 'failed' : 'passed'}] [live chromium]`) };
    expect(evaluate(m, [t('x.test.ts', 'mocked unit proof')], live)[0]).toMatchObject({ status: 'failing', matched: 8, failed: 1 });
  });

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
  it('keeps the previous file when the verdict is unchanged, replaces it when it changes', () => {
    const a = buildReport(manifest, [t('x.test.ts', 'alpha'), t('y.test.ts', 'any')], 'sha1', new Date('2026-01-01'));
    const same = buildReport(manifest, [t('x.test.ts', 'alpha'), t('y.test.ts', 'any')], 'sha2', new Date('2026-02-02'));
    const changed = buildReport(manifest, [t('x.test.ts', 'alpha', 'failed'), t('y.test.ts', 'any')], 'sha3', new Date('2026-03-03'));
    expect(stabilise(a, same)).toBe(a);
    expect(stabilise(a, changed)).toBe(changed);
    expect(stabilise(null, a)).toBe(a);
    expect(stabilise(a, same, () => false)).toBe(same); // hand-edited metadata is replaced, not preserved
  });
  it('lists the matched tests as evidence', () => {
    const r = evaluate(manifest, [t('x.test.ts', 'alpha one'), t('y.test.ts', 'any')]);
    expect(r[0].evidence).toEqual(['x.test.ts > alpha one [passed]', 'y.test.ts > any [passed]']);
  });
  it('metadata is checked against git: a real commit with its true date passes; a forged date or SHA does not', () => {
    const root = resolve(import.meta.dirname, '..');
    const sha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root }).toString().trim();
    const date = new Date(execFileSync('git', ['show', '-s', '--format=%cI', 'HEAD'], { cwd: root }).toString().trim()).toISOString();
    const ok = metaMatchesGit(root);
    const base = buildReport(manifest, [], sha, new Date(date));
    expect(ok(base)).toBe(true);
    expect(ok({ ...base, generatedAt: '2030-01-01T00:00:00.000Z' })).toBe(false);
    expect(ok({ ...base, commit: 'f'.repeat(40) })).toBe(false);
    expect(ok({ ...base, commit: null })).toBe(false);
  });
});
