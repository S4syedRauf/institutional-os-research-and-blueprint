import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildReport, metaMatchesGit, collectTests, evaluate, stabilise, type Manifest, type TestRecord } from './trust-report.js';

const t = (file: string, fullName: string, status = 'passed'): TestRecord => ({ file, fullName, status });
const manifest: Manifest = {
  checks: [
    { id: 'a', title: 'A', proof: 'p', covers: [{ file: 'x.test.ts', title: 'alpha' }, { file: 'y.test.ts' }] },
    { id: 'b', title: 'B', proof: 'p', covers: [] },
  ],
};

describe('trust checklist generator', () => {
  it('browser-signin runs on every PR independently of unit reports and fails closed', () => {
    const workflow = readFileSync(resolve(import.meta.dirname, '../../.github/workflows/platform-ci.yml'), 'utf8');
    const browser = workflow.split('  compose-e2e:')[1]!;
    expect(browser).toContain('name: browser-signin');
    expect(workflow).toContain('pull_request:');
    expect(workflow).not.toMatch(/^\s*paths(?:-ignore)?:/m);
    expect(browser).not.toMatch(/^\s*(needs|continue-on-error):/m);
    expect(browser).toContain('set -euo pipefail');
    expect(browser).toContain('pnpm exec playwright test | tee .reports/browser-job.log');
    expect(browser).toContain('scripts/browser-signin-check.ts .reports/browser.json');
    expect(browser).toContain('NEGATIVE CONTROL: localStorage token contamination was rejected');
    expect(browser).toContain('NEGATIVE CONTROL: genuine expired signed token -> API 401');
  });

  it('browser sign-in is absent from the unit manifest and report, never promoted by mocked selectors', () => {
    const real = JSON.parse(readFileSync(resolve(import.meta.dirname, '../trust/checks.json'), 'utf8')) as Manifest;
    expect(real.checks).toHaveLength(14);
    expect(real.checks.some((c) => c.id === 'browser-signin')).toBe(false);
    const mocked = [t('apps/web/src/auth/auth.e2e.test.tsx', 'unauthenticated → IdP redirect → token → guarded page renders')];
    expect(buildReport(real, mocked, null).checks.some((c) => c.id === 'browser-signin')).toBe(false);
  });

  it('CI uploads generated reports without committed-result seeds, equality, stamps or cross-job waits', () => {
    const workflow = readFileSync(resolve(import.meta.dirname, '../../.github/workflows/platform-ci.yml'), 'utf8');
    const ignore = readFileSync(resolve(import.meta.dirname, '../.gitignore'), 'utf8');
    expect(ignore).toContain('apps/web/src/generated/trust-checks.json');
    expect(ignore).toContain('ops/e2e/evidence/');
    expect(workflow).toContain('run: pnpm trust:render');
    expect(workflow).toContain('name: browser-signin-proof');
    expect(workflow).toContain('name: trust-checks');
    expect(workflow).not.toContain('run: pnpm trust:report');
    expect(workflow).not.toContain('scripts/browser-evidence.ts');
    expect(workflow).not.toContain('live-trust-checks.json');
    expect(workflow).not.toContain('git diff --exit-code');
    expect(workflow).not.toContain('gh api');
    const generator = readFileSync(resolve(import.meta.dirname, 'trust-report.ts'), 'utf8');
    expect(generator).not.toContain('ops/e2e/evidence/browser-signin.json');
    expect(generator).not.toContain('--browser=');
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
