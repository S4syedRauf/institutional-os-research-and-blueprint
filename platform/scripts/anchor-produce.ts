/**
 * scripts/anchor-produce.ts — publish one signed anchor manifest (T-1.4, ADR-0012).
 *
 * Usage:
 *   tsx scripts/anchor-produce.ts --database-url URL --store-dir DIR --key-file FILE --key-id ID
 *                                 [--result FILE] [--now ISO8601] [--full-walk]
 *
 * --full-walk walks every tenant from genesis (the daily schedule). Without it the walk starts AT the
 * anchored row, inclusive: that row's hash is re-derived from its content and stored prev_hash, so an edit to
 * the head row is still caught, at a cost proportional to the rows added since the last anchor.
 *
 * Exit 0 = a manifest was written. Exit 3 = the chain is broken or behind the anchor: NOTHING is written
 * (an anchor that signs a broken chain is worse than no anchor). Exit 2 = bad usage.
 *
 * The store here is a local directory (the only publisher this repository implements). No storage credential
 * exists in this repository, and none is read from it.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { LocalDirectoryPublisher, produceAnchor } from './anchor-lib.js';

const arg = (name: string): string | undefined => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
};
const required = (name: string): string => {
  const v = arg(name);
  if (!v) {
    console.error(`anchor-produce: --${name} is required`);
    process.exit(2);
  }
  return v;
};

async function main(): Promise<void> {
  const databaseUrl = required('database-url');
  const storeDir = required('store-dir');
  const keyFile = required('key-file');
  const keyId = required('key-id');
  const nowArg = arg('now');

  const result = await produceAnchor({
    databaseUrl,
    store: new LocalDirectoryPublisher(storeDir),
    privateKeyPem: readFileSync(keyFile, 'utf8'),
    keyId,
    fullWalk: process.argv.includes('--full-walk'),
    ...(nowArg ? { now: new Date(nowArg) } : {}),
  });

  const out = arg('result');
  if (out) writeFileSync(out, `${JSON.stringify(result, null, 2)}\n`);

  if (!result.ok) {
    for (const f of result.failures) console.error(`  refused: ${f}`);
    console.error(`ANCHOR REFUSED [${result.failures[0]}]: no manifest was written`);
    process.exit(3);
  }
  const progress = result.verified
    .map((v) => `${v.tenantId.slice(-4)}=${v.toSeq} (${v.toSeq > v.fromSeq ? `verified ${v.fromSeq + 1}..${v.toSeq}` : `nothing new since ${v.fromSeq}`})`)
    .join(', ');
  console.log(`  anchored ${result.manifest?.tenants.length ?? 0} tenant(s): ${progress}`);
  console.log(`  manifest: ${result.key}`);
  console.log(`  prev_manifest_sha256: ${result.manifest?.prevManifestSha256 ?? '(first manifest)'}`);
  console.log(`  walk: ${process.argv.includes('--full-walk') ? 'from genesis (full)' : 'from the anchored row, inclusive'}`);
  console.log(`  timings: heads ${result.timings.readHeadsMs} ms, verify ${result.timings.verifyMs} ms, total ${result.timings.totalMs} ms`);
  console.log('ANCHOR WRITTEN');
}

main().catch((e: unknown) => {
  console.error(`ANCHOR FAILED [internal]: ${e instanceof Error ? e.message : String(e)}`);
  process.exit(3);
});
