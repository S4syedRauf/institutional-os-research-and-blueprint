/**
 * scripts/anchor-verify.ts — check the database against its published anchors (T-1.4, ADR-0012).
 *
 * Usage:
 *   tsx scripts/anchor-verify.ts --database-url URL --store-dir DIR --public-keys-dir DIR
 *                                [--result FILE] [--now ISO8601] [--staleness-hours N]
 *
 * Exit 0 = every check held. Exit 3 = a finding (signature, manifest chain, anchored row, forward chain,
 * staleness, tenant set). Exit 2 = bad usage.
 *
 * A finding is not necessarily an attack: after a restore, `head_behind_anchor`/`anchored_row_missing` is
 * EXPECTED, and ADR-0012 says it must be reported as an incident and recorded with a rollback manifest —
 * never silenced by deleting anchors.
 */
import { writeFileSync } from 'node:fs';
import { LocalDirectoryPublisher, STALENESS_LIMIT_MS, verifyAnchors } from './anchor-lib.js';

const arg = (name: string): string | undefined => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
};
const required = (name: string): string => {
  const v = arg(name);
  if (!v) {
    console.error(`anchor-verify: --${name} is required`);
    process.exit(2);
  }
  return v;
};

async function main(): Promise<void> {
  const hours = arg('staleness-hours');
  const nowArg = arg('now');
  const result = await verifyAnchors({
    databaseUrl: required('database-url'),
    store: new LocalDirectoryPublisher(required('store-dir')),
    publicKeysDir: required('public-keys-dir'),
    ...(nowArg ? { now: new Date(nowArg) } : {}),
    ...(hours ? { stalenessLimitMs: Number(hours) * 60 * 60 * 1000 } : {}),
  });

  const out = arg('result');
  if (out) writeFileSync(out, `${JSON.stringify(result, null, 2)}\n`);

  console.log(`  manifests: ${result.manifests}${result.latest ? `, latest ${result.latest.generatedAt} (${Math.round(result.latest.ageMs / 1000)} s old)` : ''}`);
  for (const t of result.tenants) console.log(`  tenant ${t.tenantId}: anchored ${t.anchoredSeq}, db ${t.dbSeq ?? '-'} -> ${t.status}`);
  if (!result.ok) {
    for (const f of result.failures) console.error(`  finding: ${f}`);
    console.error(`ANCHOR CHECK FAILED [${result.failures[0]}]: ${result.failures.length} finding(s)`);
    process.exit(3);
  }
  console.log(`  staleness limit: ${(hours ? Number(hours) * 60 * 60 * 1000 : STALENESS_LIMIT_MS) / 3_600_000} h`);
  console.log('ANCHOR CHECK OK');
}

main().catch((e: unknown) => {
  console.error(`ANCHOR CHECK FAILED [internal]: ${e instanceof Error ? e.message : String(e)}`);
  process.exit(3);
});
