/**
 * scripts/anchor-acknowledge.ts — record a restore/rollback in the anchor store (T-1.4, ADR-0012).
 *
 * Run this AFTER a restore and BEFORE the restored database takes traffic:
 *
 *   tsx scripts/anchor-acknowledge.ts --database-url URL --store-dir DIR \
 *        --key-file ROLLBACK_KEY.pem --key-id ROLLBACK_KEY_ID \
 *        --reason "restored from the 03:00 dump after the disk failure" --approved-by "name"
 *
 * It reads the current heads, compares them with the last manifest, and publishes a SIGNED manifest whose
 * tenants are the restored heads and whose `rollback` block records what was lost. The verifier then accepts
 * the shorter history as acknowledged; without this, a restore and a truncation attack are indistinguishable
 * and both fail — which is the correct default, and the reason this exists.
 *
 * Exit 0 = acknowledgement published. Exit 3 = nothing to acknowledge (or no previous manifest): an
 * acknowledgement issued "just in case" would make a future truncation look routine.
 *
 * THE KEY IS NOT THE PRODUCER'S KEY (ADR-0013 §5). The producer signs "I verified this chain"; this signs "I accept
 * that history was lost", which is a human decision. The verifier refuses an acknowledgement whose key id is not in
 * `rollback-key-ids.txt`, so passing the producer's key here produces a manifest that verifies as a signature and
 * still fails the check. That is deliberate.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { LocalDirectoryPublisher, acknowledgeRollback } from './anchor-lib.js';

const arg = (name: string): string | undefined => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
};
const required = (name: string): string => {
  const v = arg(name);
  if (!v) {
    console.error(`anchor-acknowledge: --${name} is required`);
    process.exit(2);
  }
  return v;
};

async function main(): Promise<void> {
  const reason = required('reason');
  const approvedBy = required('approved-by');
  const nowArg = arg('now');
  const keyId = required('key-id');
  if (/^(ci-|producer|anchor-ci)/.test(keyId)) {
    // Not a security control (the verifier is), just a loud warning at the moment a human could still change it.
    console.error(`  warning: key id "${keyId}" looks like a producer key; the verifier will refuse it unless it is`);
    console.error('           listed in rollback-key-ids.txt, which it must not be.');
  }
  const result = await acknowledgeRollback({
    databaseUrl: required('database-url'),
    store: new LocalDirectoryPublisher(required('store-dir')),
    privateKeyPem: readFileSync(required('key-file'), 'utf8'),
    keyId,
    reason,
    approvedBy,
    ...(nowArg ? { now: new Date(nowArg) } : {}),
  });

  const out = arg('result');
  if (out) writeFileSync(out, `${JSON.stringify(result, null, 2)}\n`);

  if (!result.ok) {
    for (const f of result.failures) console.error(`  refused: ${f}`);
    console.error(`ACKNOWLEDGEMENT REFUSED [${result.failures[0]}]: no manifest was written`);
    process.exit(3);
  }
  for (const r of result.rolledBack) console.log(`  rollback acknowledged: ${r.tenantId} ${r.fromSeq} -> ${r.toSeq}`);
  console.log(`  manifest: ${result.key}`);
  console.log(`  approved_by: ${approvedBy}`);
  console.log('ROLLBACK ACKNOWLEDGED');
}

main().catch((e: unknown) => {
  console.error(`ACKNOWLEDGEMENT FAILED [internal]: ${e instanceof Error ? e.message : String(e)}`);
  process.exit(3);
});
