import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { migrate } from '../../packages/db/src/migrate.js';
import { seedDrillData } from '../../scripts/drill-seed.js';
import { generateAnchorKeyPair, LocalDirectoryPublisher, produceAnchor } from '../../scripts/anchor-lib.js';
import { ADMIN_URL, APP_PASSWORD } from './env.js';

const ROOT = resolve(import.meta.dirname, '../..');
const TMP = mkdtempSync(join(tmpdir(), 'ios-timing-test-'));
const DB = `ios_timing_src_${process.pid}`;
const source = new URL(ADMIN_URL);
source.pathname = `/${DB}`;
const SOURCE_URL = source.toString();
const DATE = spawnSync('which', ['date'], { encoding: 'utf8' }).stdout.trim();
const NODE = process.execPath;

async function admin(sql: string): Promise<void> {
  const client = new pg.Client({ connectionString: ADMIN_URL });
  await client.connect();
  try { await client.query(sql); } finally { await client.end(); }
}

beforeAll(async () => {
  await admin(`create database ${DB}`);
  await migrate(SOURCE_URL, resolve(ROOT, 'db/migrations'));
  await seedDrillData(SOURCE_URL, { persons: 120, auditEvents: 5, label: 'timing-regression' });
}, 180_000);
afterAll(async () => { await admin(`drop database if exists ${DB} with (force)`); });

interface TimingResult {
  ok: boolean;
  failures: string[];
  durationMs: number;
  timings: { dumpMs: number; restoreMs: number; digestMs: number; chainVerifyMs: number; totalMs: number };
  newAuditEvent: { verified: boolean };
  authz: { ok: boolean; ms: number };
  anchor?: { ok: boolean; ms: number };
}

function run(label: string, env: NodeJS.ProcessEnv, extra: string[] = []) {
  const result = join(TMP, `${label}.json`);
  const r = spawnSync('bash', ['ops/backup-restore-drill.sh', '--source-url', SOURCE_URL,
    '--admin-url', ADMIN_URL, '--app-password', APP_PASSWORD, '--result', result, ...extra], {
    cwd: ROOT, encoding: 'utf8', timeout: 240_000, env: { ...process.env, ...env },
  });
  const output = `${r.stdout ?? ''}${r.stderr ?? ''}`;
  let data: TimingResult | undefined;
  try { data = JSON.parse(readFileSync(result, 'utf8')) as TimingResult; } catch { /* early refusal */ }
  const proof = process.env.IOS_RESTORE_DIAGNOSTICS_DIR;
  if (proof) {
    mkdirSync(proof, { recursive: true });
    writeFileSync(join(proof, `timing-${label}.log`), output);
    writeFileSync(join(proof, `timing-${label}.json`), JSON.stringify({ status: r.status, result: data ?? null }, null, 2) + '\n');
  }
  return { status: r.status, output, data };
}

describe('real restore monotonic timing', () => {
  it('a backwards wall clock cannot zero a real completed dump or restore', () => {
    // The break caught: measuring the real operation with wall subtraction plus a zero clamp.
    // Only date +%s%3N is faulted; scratch naming, PG clients and the actual restore/checker are real.
    const bin = join(TMP, 'backwards-bin');
    mkdirSync(bin);
    const counter = join(TMP, 'wall-counter');
    writeFileSync(join(bin, 'date'), `#!/usr/bin/env bash\nif [ "\${1:-}" = '+%s%3N' ]; then\n n=$(cat "$IOS_TIMING_COUNTER" 2>/dev/null || echo 0)\n n=$((n + 1)); printf '%s' "$n" > "$IOS_TIMING_COUNTER"\n echo $((2000000 - n * 1000))\nelse\n exec "$IOS_REAL_DATE" "$@"\nfi\n`, { mode: 0o755 });
    const r = run('backwards', { PATH: `${bin}:${process.env.PATH ?? ''}`, IOS_TIMING_COUNTER: counter, IOS_REAL_DATE: DATE });
    expect(r.status, r.output).toBe(0);
    expect(r.output).toContain('DUMP VERIFIED');
    expect(r.output).toContain('DRILL CHECK OK');
    expect(r.data!.ok).toBe(true);
    expect(r.data!.failures).toEqual([]);
    expect(r.data!.newAuditEvent.verified).toBe(true);
    expect(r.data!.authz.ok).toBe(true);
    expect(r.data!.timings.dumpMs).toBeGreaterThan(0);
    expect(r.data!.timings.restoreMs).toBeGreaterThan(0);
    expect(r.data!.durationMs).toBe(r.data!.timings.totalMs);
    expect(r.data!.durationMs).toBeGreaterThanOrEqual(r.data!.timings.dumpMs + r.data!.timings.restoreMs);
  }, 300_000);

  it('a clock-helper failure refuses the shell drill rather than producing a passing zero', () => {
    // No fake database result: only the measurement dependency fails before dumping.
    const bin = join(TMP, 'failed-clock-bin');
    mkdirSync(bin);
    writeFileSync(join(bin, 'node'), `#!/usr/bin/env bash\ncase "$*" in\n *scripts/monotonic-clock.ts*) echo 'invalid_monotonic_time: forced clock failure' >&2; exit 3 ;;\n *) exec "$IOS_REAL_NODE" "$@" ;;\nesac\n`, { mode: 0o755 });
    const r = run('failed-clock', { PATH: `${bin}:${process.env.PATH ?? ''}`, IOS_REAL_NODE: NODE });
    expect(r.status, r.output).toBe(3);
    expect(r.output).toContain('invalid_monotonic_time');
    expect(r.output).not.toContain('DRILL CHECK OK');
    expect(r.data).toBeUndefined();
  }, 300_000);

  it('final total includes real anchor verification and matches duration exactly', async () => {
    // A total captured before the final check or two different total endpoints breaks this assertion.
    const keys = join(TMP, 'keys');
    const store = join(TMP, 'anchors');
    const key = generateAnchorKeyPair();
    mkdirSync(keys);
    writeFileSync(join(keys, 'producer-timing.pub.pem'), key.publicKeyPem);
    const produced = await produceAnchor({ databaseUrl: SOURCE_URL, store: new LocalDirectoryPublisher(store),
      privateKeyPem: key.privateKeyPem, keyId: 'producer-timing' });
    expect(produced.ok).toBe(true);
    // Delay only the real anchor manifest read; bytes, signature and database verification remain real.
    // This exceeds unrelated prefix overhead, making a pre-anchor total observably wrong.
    const hook = join(TMP, 'anchor-read-delay.mjs');
    writeFileSync(hook, `import fs from 'node:fs';\nimport { syncBuiltinESMExports } from 'node:module';\nconst read = fs.readFileSync;\nfs.readFileSync = function(path, ...args) {\n if (String(path).startsWith(${JSON.stringify(store + '/')})) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 3000);\n return read.call(this, path, ...args);\n};\nsyncBuiltinESMExports();\n`);
    const r = run('anchored', { NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --import ${hook}`.trim() },
      ['--anchor-store', store, '--anchor-keys', keys]);
    expect(r.status, r.output).toBe(0);
    expect(r.data!.anchor!.ok).toBe(true);
    expect(r.data!.anchor!.ms).toBeGreaterThanOrEqual(3000);
    const t = r.data!.timings;
    expect(r.data!.durationMs).toBe(t.totalMs);
    expect(t.totalMs).toBeGreaterThanOrEqual(t.dumpMs + t.restoreMs + t.digestMs + t.chainVerifyMs + r.data!.authz.ms + r.data!.anchor!.ms);
  }, 300_000);
});
