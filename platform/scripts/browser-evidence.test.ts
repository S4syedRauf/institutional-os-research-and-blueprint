import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { join, resolve } from 'node:path';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import {
  BROWSER_PROOFS,
  BROWSER_SPEC,
  assessBrowserEvidence,
  computeCodeDigest,
  parsePlaywrightReport,
  stampBrowserEvidence,
  type BrowserEvidenceEnvelope,
} from './browser-evidence.js';

const root = resolve(import.meta.dirname, '..');
const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root }).toString().trim();
const rawReport = (change: (title: string, index: number) => Record<string, unknown> = () => ({ status: 'passed', retry: 0, flaky: false })) => ({
  suites: [{
    file: BROWSER_SPEC,
    specs: BROWSER_PROOFS.map((title, index) => ({ title, tests: [{ projectName: 'chromium', results: [change(title, index)] }] })),
  }],
});
const envelope = (raw = rawReport()): BrowserEvidenceEnvelope => stampBrowserEvidence(raw, root, { IOS_SOURCE_COMMIT: commit, GITHUB_RUN_ID: 'run-1' });

describe('browser evidence contract', () => {
  it('parses the actual Playwright JSON reporter shape and selects Chromium proofs', () => {
    const parsed = parsePlaywrightReport(rawReport());
    expect(parsed.verdict).toBe('proven');
    expect(parsed.outcomes.map((o) => o.title)).toEqual([...BROWSER_PROOFS]);
    expect(parsed.stats).toMatchObject({ expected: 7, chromium: 7, discovered: 7, passed: 7, failed: 0, skipped: 0 });
  });

  it('proves exactly seven fresh passing Chromium outcomes', () => {
    const e = envelope();
    expect(assessBrowserEvidence(e, root, commit)).toMatchObject({ status: 'proven' });
  });

  it.each(['failed', 'skipped'] as const)('marks one %s outcome as failing', (status) => {
    const e = envelope(rawReport((_title, index) => ({ status: index === 0 ? status : 'passed', retry: 0, flaky: false })));
    expect(assessBrowserEvidence(e, root, commit)).toMatchObject({ status: 'failing' });
  });

  it('does not prove a retried or flaky outcome', () => {
    const retried = envelope(rawReport((_title, index) => ({ status: 'passed', retry: index === 0 ? 1 : 0, flaky: false })));
    const flaky = envelope(rawReport((_title, index) => ({ status: 'passed', retry: 0, flaky: index === 0 })));
    expect(assessBrowserEvidence(retried, root, commit)).toMatchObject({ status: 'unverified' });
    expect(assessBrowserEvidence(flaky, root, commit)).toMatchObject({ status: 'unverified' });
  });

  it('does not prove a missing proof, stale digest, or bad stats/errors', () => {
    const missing = envelope({ suites: [{ file: BROWSER_SPEC, specs: BROWSER_PROOFS.slice(1).map((title) => ({ title, tests: [{ projectName: 'chromium', results: [{ status: 'passed', retry: 0 }] }] })) }] });
    const stale = { ...envelope(), codeDigest: '0'.repeat(64) };
    const badStats = { ...envelope(), stats: { ...envelope().stats, passed: 6 } };
    const badErrors = { ...envelope(), errors: ['collector failed'] };
    expect(assessBrowserEvidence(missing, root, commit)).toMatchObject({ status: 'unverified' });
    expect(assessBrowserEvidence(stale, root, commit)).toMatchObject({ status: 'unverified' });
    expect(assessBrowserEvidence(badStats, root, commit)).toMatchObject({ status: 'unverified' });
    expect(assessBrowserEvidence(badErrors, root, commit)).toMatchObject({ status: 'unverified' });
  });

  it('cannot prove an envelope with no raw Playwright reporter output', () => {
    const e = envelope();
    delete e.rawReport;
    expect(assessBrowserEvidence(e, root, commit)).toMatchObject({ status: 'unverified' });
  });

  it('invalidates stored browser proof when the tracked compose-e2e workflow changes', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ios-browser-digest-'));
    try {
      const platform = join(dir, 'platform');
      mkdirSync(platform, { recursive: true });
      mkdirSync(join(dir, '.github/workflows'), { recursive: true });
      writeFileSync(join(platform, 'runtime.ts'), 'export const value = 1;\n');
      const workflow = join(dir, '.github/workflows/platform-ci.yml');
      writeFileSync(workflow, 'run: playwright test\n');
      execFileSync('git', ['init', dir], { stdio: 'ignore' });
      execFileSync('git', ['add', '.'], { cwd: dir, stdio: 'ignore' });
      const before = computeCodeDigest(platform);
      writeFileSync(workflow, 'run: echo removed-browser-test\n');
      expect(computeCodeDigest(platform)).not.toBe(before);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});
