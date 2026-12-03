/**
 * Elapsed time only: never use these endpoints as UTC timestamps.
 * CLI: `tsx scripts/monotonic-clock.ts now` or `elapsed-ms START_NS [END_NS]`.
 * Same-host processes exchange unsigned decimal bigint nanoseconds; only the difference becomes Number.
 * Shell intervals include end-helper launch/scheduling overhead, not pure PG syscall latency.
 * Invalid inputs emit invalid_monotonic_time on stderr and exit 3, never a clamped/default duration.
 */
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const invalid = (reason: string): never => { throw new Error(`invalid_monotonic_time:${reason}`); };

/** @returns A same-host monotonic endpoint in nanoseconds, unrelated to UTC wall time. */
export function monotonicNowNs(): bigint { return process.hrtime.bigint(); }

/**
 * @param value - Unsigned decimal nanoseconds, preserved without Number conversion.
 * @returns The full-precision endpoint.
 * @throws {Error} invalid_monotonic_time for malformed or negative input.
 */
export function parseMonotonicNs(value: string): bigint {
  if (!/^\d+$/.test(value)) return invalid('expected_unsigned_decimal_nanoseconds');
  return BigInt(value);
}

/**
 * @param value - Finite nonnegative decimal milliseconds (zero is valid for an unmeasured supplied dump).
 * @returns The duration without integer truncation.
 * @throws {Error} invalid_monotonic_time for malformed, negative or nonfinite input.
 */
export function parseDurationMs(value: string): number {
  if (!/^\d+(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(value)) return invalid('expected_nonnegative_decimal_milliseconds');
  const duration = Number(value);
  if (!Number.isFinite(duration)) return invalid('nonfinite_duration');
  return duration;
}

/**
 * @param start - Nonnegative monotonic nanoseconds; not Date.now milliseconds.
 * @param end - Ordered endpoint, or a fresh monotonic sample.
 * @returns Fractional elapsed milliseconds, subtracting bigint before converting the difference.
 * @throws {Error} invalid_monotonic_time for reversed/negative endpoints or nonfinite conversion.
 * @example elapsedMilliseconds(10000000n, 11234567n) // 1.234567
 */
export function elapsedMilliseconds(start: bigint, end: bigint = monotonicNowNs()): number {
  if (start < 0n || end < start) return invalid('negative_or_reversed_endpoint');
  const duration = Number(end - start) / 1_000_000;
  if (!Number.isFinite(duration)) return invalid('nonfinite_duration');
  return duration;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // Sample before parsing/printing; absent END_NS includes process launch overhead, not a fabricated minimum.
  const sampledEnd = monotonicNowNs();
  try {
    const [mode, start, end, ...extra] = process.argv.slice(2);
    if (mode === 'now' && start === undefined) {
      console.log(sampledEnd.toString());
    } else if (mode === 'elapsed-ms' && start !== undefined && extra.length === 0) {
      console.log(elapsedMilliseconds(parseMonotonicNs(start), end === undefined ? sampledEnd : parseMonotonicNs(end)));
    } else {
      invalid('usage_now_or_elapsed_ms_START_NS_optional_END_NS');
    }
  } catch (e) {
    console.error(e instanceof Error ? e.message : 'invalid_monotonic_time:unknown');
    process.exit(3);
  }
}
