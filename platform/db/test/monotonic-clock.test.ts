import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { elapsedMilliseconds, parseMonotonicNs, parseDurationMs } from '../../scripts/monotonic-clock.js';

const ROOT = resolve(import.meta.dirname, '../..');
const clock = (...args: string[]) => spawnSync('node_modules/.bin/tsx', ['scripts/monotonic-clock.ts', ...args], {
  cwd: ROOT, encoding: 'utf8', timeout: 10_000,
});

describe('monotonic drill elapsed clock', () => {
  // A wall-time subtraction, Number(endpoint), integer rounding or clamp would break these values.
  it('retains fractional milliseconds and full bigint endpoint precision', () => {
    expect(elapsedMilliseconds(9_007_199_254_740_993n, 9_007_199_254_740_994n)).toBe(0.000001);
    expect(elapsedMilliseconds(10_000_000n, 11_234_567n)).toBe(1.234567);
  });

  it('rejects reversed or negative monotonic endpoints instead of clamping them', () => {
    expect(() => elapsedMilliseconds(2n, 1n)).toThrow('invalid_monotonic_time');
    expect(() => elapsedMilliseconds(-1n, 1n)).toThrow('invalid_monotonic_time');
  });

  it.each(['-1', '1.5', 'NaN', 'Infinity', '', '0x10'])('rejects malformed nanosecond endpoint %j', (value) => {
    expect(() => parseMonotonicNs(value)).toThrow('invalid_monotonic_time');
  });

  it('parses decimal durations without rounding and rejects nonfinite or negative durations', () => {
    expect(parseDurationMs('0.000001')).toBe(0.000001);
    expect(parseDurationMs('0')).toBe(0); // supplied dumps legitimately have no measured dump interval
    for (const value of ['NaN', 'Infinity', '-1', '', '0x10']) {
      expect(() => parseDurationMs(value)).toThrow('invalid_monotonic_time');
    }
    expect(() => elapsedMilliseconds(0n, 10n ** 400n)).toThrow('invalid_monotonic_time');
  });

  it('transports ordered clock endpoints across independent Node processes on this host', () => {
    const start = clock('now');
    expect(start.status).toBe(0);
    expect(start.stdout.trim()).toMatch(/^\d+$/);
    const end = clock('now');
    expect(end.status).toBe(0);
    const elapsed = clock('elapsed-ms', start.stdout.trim(), end.stdout.trim());
    expect(elapsed.status).toBe(0);
    expect(Number(elapsed.stdout)).toBeGreaterThan(0);
    // CLI endpoint capture includes actual process startup, not a fabricated minimum or exact latency.
    const sampled = clock('elapsed-ms', start.stdout.trim());
    expect(sampled.status).toBe(0);
    expect(Number(sampled.stdout)).toBeGreaterThan(Number(elapsed.stdout));
  });

  it('CLI preserves sub-millisecond output and fails loudly for invalid or reversed inputs', () => {
    const fractional = clock('elapsed-ms', '9007199254740993', '9007199254740994');
    expect(fractional.status).toBe(0);
    expect(Number(fractional.stdout)).toBe(0.000001);
    for (const args of [['elapsed-ms', '2', '1'], ['elapsed-ms', 'NaN'], ['unknown']]) {
      const rejected = clock(...args);
      expect(rejected.status).toBe(3);
      expect(rejected.stderr).toContain('invalid_monotonic_time');
      expect(rejected.stdout).toBe('');
    }
  });

  it('checker refuses legacy wall starts and invalid durations before touching dump or database', () => {
    for (const args of [['--started-ms', '1'], ['--dump-ms', 'NaN'], ['--restore-ms', '-1'], ['--started-ns', 'bad']]) {
      const r = spawnSync('node_modules/.bin/tsx', ['scripts/restore-drill-check.ts', ...args], {
        cwd: ROOT, encoding: 'utf8', timeout: 10_000,
      });
      expect(r.status).toBe(3);
      expect(r.stderr).toContain('invalid_monotonic_time');
    }
  });
});
