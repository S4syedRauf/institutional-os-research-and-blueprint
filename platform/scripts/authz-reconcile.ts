/**
 * scripts/authz-reconcile.ts — does the authorization state match the ledger? (ADR-0013, task T-1.5)
 *
 * Usage:
 *   tsx scripts/authz-reconcile.ts --database-url URL [--tenant UUID] [--result FILE]
 *
 * Exit 0 = every tenant reconciles and nothing is unattributed.
 * Exit 3 = at least one finding. Exit 2 = bad usage. Exit 4 = the check could not run (not a pass).
 *
 * A finding is never a warning: this is the gate that says "no change to access without an event", so a single
 * missing_event is a failure of the whole run.
 */
import { writeFileSync } from 'node:fs';
import { reconcileAuthzState } from './authz-state-lib.js';

const arg = (name: string): string | undefined => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
};

async function main(): Promise<void> {
  const databaseUrl = arg('database-url');
  if (!databaseUrl) {
    console.error('usage: tsx scripts/authz-reconcile.ts --database-url URL [--tenant UUID] [--result FILE]');
    process.exit(2);
  }
  const tenant = arg('tenant');
  const result = await reconcileAuthzState({ databaseUrl, ...(tenant ? { tenantId: tenant } : {}) });
  const out = arg('result');
  if (out) writeFileSync(out, `${JSON.stringify(result, null, 2)}\n`);

  console.log(`  digest version ${result.digestVersion}; schema fingerprint ${result.schemaFingerprint.slice(0, 16)}…`);
  for (const t of result.tenants) {
    const counts = Object.entries(t.diffCounts).map(([k, n]) => `${k}=${n}`).join(' ') || 'no diffs';
    console.log(`  tenant ${t.tenantId}: head ${t.headSeq}, ${t.rows} rows, ${counts}, unattributed=${t.unattributed.length} -> ${t.status}`);
    for (const d of t.diffs.slice(0, 5)) console.log(`    ${d.kind}: ${d.tbl} ${d.rowId}`);
    for (const u of t.unattributed.slice(0, 5)) console.log(`    unattributed: seq ${u.seq} ${u.action} ${u.tbl} ${u.rowId}`);
  }
  if (!result.ok) {
    console.error(`AUTHZ STATE DOES NOT RECONCILE: ${result.failures.length} finding(s)`);
    for (const f of result.failures.slice(0, 20)) console.error(`  ${f}`);
    process.exit(3);
  }
  console.log(`AUTHZ STATE RECONCILES: ${result.tenants.length} tenant(s), ${result.tenants.reduce((n, t) => n + t.rows, 0)} rows, 0 findings`);
}

main().catch((e: unknown) => {
  console.error(`reconcile failed to run: ${e instanceof Error ? e.message : String(e)}`);
  process.exit(4);
});
