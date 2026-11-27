/**
 * trust-report.ts — generates the Gate 0 trust checklist from test output.
 * ---------------------------------------------------------------------------
 * Nothing here is typed in by hand. Input: trust/checks.json (what each check
 * means and which tests would prove it) + Vitest JSON reports. Output: a JSON
 * file the web console imports. A check is
 *   proven     — every selector matched >= 1 test and all matched tests passed
 *   failing    — some matched test failed
 *   unverified — no selectors, or a selector matched nothing (never "passing")
 *
 *   pnpm trust:report     (runs both suites with --reporter=json, then this)
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export type TrustStatus = 'proven' | 'failing' | 'unverified';
export interface Selector { file: string; title?: string }
export interface CheckDef { id: string; title: string; proof: string; covers: Selector[] }
export interface Manifest { checks: CheckDef[] }
export interface TestRecord { file: string; fullName: string; status: string }
export interface TrustCheckResult {
  id: string; title: string; proof: string; status: TrustStatus; matched: number; failed: number; reason: string;
}
export interface TrustReport { generatedAt: string; commit: string | null; totals: Record<TrustStatus, number>; checks: TrustCheckResult[] }

/** Flattens Vitest JSON reporter output; files are made relative to `root`. */
export const collectTests = (report: unknown, root: string): TestRecord[] => {
  const out: TestRecord[] = [];
  const results = (report as { testResults?: { name: string; assertionResults?: { fullName: string; status: string }[] }[] }).testResults ?? [];
  const norm = (p: string) => p.replace(/\\/g, '/');
  for (const f of results) {
    const rel = norm(f.name).startsWith(norm(root)) ? norm(f.name).slice(norm(root).length).replace(/^\//, '') : norm(f.name);
    for (const a of f.assertionResults ?? []) out.push({ file: rel, fullName: a.fullName, status: a.status });
  }
  return out;
};

export const evaluate = (manifest: Manifest, tests: TestRecord[]): TrustCheckResult[] =>
  manifest.checks.map((c) => {
    const base = { id: c.id, title: c.title, proof: c.proof };
    if (c.covers.length === 0) return { ...base, status: 'unverified' as const, matched: 0, failed: 0, reason: 'no covering test exists' };
    let matched = 0;
    let failed = 0;
    for (const sel of c.covers) {
      const hits = tests.filter((t) => t.file.endsWith(sel.file) && (!sel.title || t.fullName.includes(sel.title)));
      if (hits.length === 0) {
        return { ...base, status: 'unverified' as const, matched, failed, reason: `no test matched ${sel.file}${sel.title ? ` / "${sel.title}"` : ''}` };
      }
      matched += hits.length;
      failed += hits.filter((t) => t.status !== 'passed').length;
    }
    return failed > 0
      ? { ...base, status: 'failing' as const, matched, failed, reason: `${failed} of ${matched} covering tests failed` }
      : { ...base, status: 'proven' as const, matched, failed, reason: `${matched} covering tests passed` };
  });

export const buildReport = (manifest: Manifest, tests: TestRecord[], commit: string | null, now = new Date()): TrustReport => {
  const checks = evaluate(manifest, tests);
  const totals: Record<TrustStatus, number> = { proven: 0, failing: 0, unverified: 0 };
  for (const c of checks) totals[c.status]++;
  return { generatedAt: now.toISOString(), commit, totals, checks };
};

const main = () => {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const args = process.argv.slice(2);
  const reports = args.filter((a) => !a.startsWith('--out='));
  const out = args.find((a) => a.startsWith('--out='))?.slice(6) ?? resolve(root, 'apps/web/src/generated/trust-checks.json');
  if (reports.length === 0) throw new Error('usage: trust-report.ts <vitest-report.json>... [--out=file]');
  const manifest = JSON.parse(readFileSync(resolve(root, 'trust/checks.json'), 'utf8')) as Manifest;
  const tests = reports.flatMap((r) => collectTests(JSON.parse(readFileSync(resolve(r), 'utf8')), root));
  const commit = process.env.GITHUB_SHA ?? null;
  const report = buildReport(manifest, tests, commit);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, `${JSON.stringify(report, null, 2)}\n`);
  for (const c of report.checks) console.log(`${c.status.padEnd(10)} ${c.id.padEnd(22)} ${c.reason}`);
  console.log(`\nproven ${report.totals.proven} / failing ${report.totals.failing} / unverified ${report.totals.unverified}  -> ${out}`);
};
if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file://').href) main();
