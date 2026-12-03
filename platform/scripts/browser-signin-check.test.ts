import { describe, expect, it } from 'vitest';
import { assertBrowserSignIn } from './browser-signin-check.js';
import { BROWSER_PROOFS, BROWSER_SPEC } from './browser-evidence.js';

const rawReport = (change: (index: number) => Record<string, unknown> = () => ({ status: 'passed', retry: 0 })) => ({
  suites: [{ file: BROWSER_SPEC, specs: BROWSER_PROOFS.map((title, index) => ({ title, tests: [{ projectName: 'chromium', results: [change(index)] }] })) }],
});

describe('independent browser-signin CI check', () => {
  it('accepts exactly seven passing Chromium proofs including the two negative controls', () => {
    expect(assertBrowserSignIn(rawReport()).stats).toEqual({ expected: 7, chromium: 7, discovered: 7, passed: 7, failed: 0, skipped: 0, retries: 0, flaky: 0 });
  });
  it.each(['failed', 'skipped', 'timedOut'] as const)('refuses a %s proof even when the other six pass', (status) => {
    expect(() => assertBrowserSignIn(rawReport((i) => ({ status: i === 0 ? status : 'passed', retry: 0 })))).toThrow('browser-signin refused');
  });
  it('refuses a missing negative control', () => {
    const raw = rawReport();
    raw.suites[0].specs = raw.suites[0].specs.filter((s) => !s.title.includes('contamination'));
    expect(() => assertBrowserSignIn(raw)).toThrow('missing Chromium proof');
  });
  it('refuses a duplicate proof', () => {
    const raw = rawReport();
    raw.suites[0].specs.push(raw.suites[0].specs[0]);
    expect(() => assertBrowserSignIn(raw)).toThrow('duplicate Chromium proof');
  });
  it.each(['retry', 'flaky'] as const)('refuses %s results', (field) => {
    expect(() => assertBrowserSignIn(rawReport((i) => ({ status: 'passed', retry: field === 'retry' && i === 0 ? 1 : 0, flaky: field === 'flaky' && i === 0 })))).toThrow('not accepted');
  });
  it('refuses another browser project instead of accepting it as Chromium', () => {
    const raw = rawReport();
    raw.suites[0].specs[0].tests[0].projectName = 'firefox';
    expect(() => assertBrowserSignIn(raw)).toThrow('missing Chromium proof');
  });
  it('refuses an envelope or empty input rather than looking up a committed result', () => {
    expect(() => assertBrowserSignIn({ rawReport: rawReport(), verdict: 'proven' })).toThrow('no suites array');
    expect(() => assertBrowserSignIn(null)).toThrow('no suites array');
  });
  it('refuses Playwright collection errors even with seven passing results', () => {
    expect(() => assertBrowserSignIn({ ...rawReport(), errors: [{ message: 'collector failed' }] })).toThrow('contains errors');
  });
});
