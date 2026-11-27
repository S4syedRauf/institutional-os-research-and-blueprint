/**
 * trust.ts — the Gate 0 trust checklist, GENERATED from test output.
 * ---------------------------------------------------------------------------
 * `pnpm trust:report` (scripts/trust-report.ts) runs the suites, matches the
 * results against trust/checks.json and writes src/generated/trust-checks.json.
 * That file is git-ignored and never hand-edited. When it does not exist (fresh
 * clone, no report yet) every check is reported "unverified" - the console can
 * never show a green tick that no test produced.
 */
export type TrustStatus = 'proven' | 'failing' | 'unverified';
export interface TrustCheck { id: string; title: string; proof: string; status: TrustStatus; reason: string; evidence?: string[] }
export interface TrustReport { generatedAt: string | null; commit: string | null; checks: TrustCheck[] }

const generated = import.meta.glob<TrustReport>('../generated/trust-checks.json', { eager: true, import: 'default' });

/** Manifest titles for the no-report case: statuses are forced to "unverified". */
const PENDING: Omit<TrustCheck, 'status' | 'reason'>[] = [
  { id: 'report', title: 'No test report in this build', proof: 'Run `pnpm trust:report` to generate the checklist from the test suites' },
];

export const loadTrustReport = (source: Record<string, TrustReport> = generated): TrustReport => {
  const found = Object.values(source)[0];
  if (found && Array.isArray(found.checks)) return found;
  return {
    generatedAt: null,
    commit: null,
    checks: PENDING.map((c) => ({ ...c, status: 'unverified' as const, reason: 'no generated report (src/generated/trust-checks.json)' })),
  };
};

export const summariseTrust = (checks: TrustCheck[]) => ({
  proven: checks.filter((c) => c.status === 'proven').length,
  failing: checks.filter((c) => c.status === 'failing').length,
  unverified: checks.filter((c) => c.status === 'unverified').length,
  total: checks.length,
});
