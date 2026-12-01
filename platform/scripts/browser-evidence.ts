/** Lossless Playwright evidence parsing and freshness validation for the live auth gate. */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export const BROWSER_SPEC = 'ops/e2e/browser-signin.spec.ts';
export const BROWSER_PROOFS = [
  'redirects to idp.localhost with code and PKCE',
  'Keycloak login form is shown',
  'real credentials return through the SPA callback',
  'Overview renders the real GET /v1/me payload',
  'localStorage is empty of tokens and contamination is rejected',
  'sessionStorage contains no access refresh or id token',
  'expired token re-authenticates instead of blanking',
] as const;
export type BrowserProofTitle = (typeof BROWSER_PROOFS)[number];
export type BrowserOutcomeStatus = 'passed' | 'failed' | 'skipped' | 'unknown';
export type BrowserVerdict = 'proven' | 'failing' | 'notproven';
export type BrowserTrustStatus = 'proven' | 'failing' | 'unverified';

export interface BrowserOutcome {
  title: string;
  file: string;
  projectName: string;
  status: BrowserOutcomeStatus;
  retry: number;
  flaky: boolean;
}
export interface BrowserStats {
  expected: number;
  chromium: number;
  discovered: number;
  passed: number;
  failed: number;
  skipped: number;
  retries: number;
  flaky: number;
}
export interface BrowserParseResult {
  outcomes: BrowserOutcome[];
  stats: BrowserStats;
  errors: string[];
  verdict: BrowserVerdict;
}
export interface BrowserEvidenceEnvelope {
  version: 1;
  source: 'playwright';
  spec: string;
  sourceCommit: string | null;
  runId: string | null;
  codeDigest: string;
  generatedAt: string;
  rawReport?: unknown;
  outcomes: BrowserOutcome[];
  stats: BrowserStats;
  errors: string[];
}
export interface BrowserEvidenceAssessment {
  status: BrowserTrustStatus;
  reason: string;
  evidence: string[];
}

type RecordValue = Record<string, unknown>;
const asRecord = (value: unknown): RecordValue | null => value !== null && typeof value === 'object' && !Array.isArray(value) ? value as RecordValue : null;
const asArray = (value: unknown): unknown[] => Array.isArray(value) ? value : [];
const stringValue = (value: unknown): string | null => typeof value === 'string' ? value : null;
const numberValue = (value: unknown): number | null => typeof value === 'number' && Number.isFinite(value) ? value : null;
const boolValue = (value: unknown): boolean => value === true;
const normalise = (value: string): string => value.replace(/\\/g, '/').replace(/^\/+/, '');
const isBrowserSpec = (value: string): boolean => normalise(value).endsWith(BROWSER_SPEC);
const isProofTitle = (value: string): value is BrowserProofTitle => (BROWSER_PROOFS as readonly string[]).includes(value);

const emptyStats = (): BrowserStats => ({ expected: BROWSER_PROOFS.length, chromium: 0, discovered: 0, passed: 0, failed: 0, skipped: 0, retries: 0, flaky: 0 });
const statusOf = (test: RecordValue, annotations: unknown[]): BrowserOutcomeStatus => {
  const annotated = annotations.map(asRecord).some((a) => ['skip', 'fixme'].includes(stringValue(a?.type) ?? ''));
  if (annotated || stringValue(test.expectedStatus) === 'skipped') return 'skipped';
  const results = asArray(test.results).map(asRecord).filter((r): r is RecordValue => r !== null);
  if (results.some((r) => ['failed', 'timedOut', 'interrupted'].includes(stringValue(r.status) ?? ''))) return 'failed';
  if (results.some((r) => stringValue(r.status) === 'skipped')) return 'skipped';
  if (results.length > 0 && results.every((r) => stringValue(r.status) === 'passed')) return 'passed';
  return 'unknown';
};
const retryOf = (test: RecordValue): number => {
  const results = asArray(test.results).map(asRecord).filter((r): r is RecordValue => r !== null);
  const resultRetries = results.reduce((n, r) => Math.max(n, numberValue(r.retry) ?? 0), 0);
  return Math.max(resultRetries, Math.max(0, results.length - 1));
};
const flakyOf = (test: RecordValue): boolean => boolValue(test.flaky) || asArray(test.results).some((r) => boolValue(asRecord(r)?.flaky));

/** Parse Playwright's JSON reporter shape, retaining only exact Chromium proof titles. */
export const parsePlaywrightReport = (report: unknown): BrowserParseResult => {
  const errors: string[] = [];
  const found: BrowserOutcome[] = [];
  const root = asRecord(report);
  if (!root || !Array.isArray(root.suites)) errors.push('Playwright report has no suites array');
  if (root && Array.isArray(root.errors) && root.errors.length > 0) errors.push('Playwright report contains errors');
  const visitSuite = (suite: RecordValue, inheritedFile = '', inheritedAnnotations: unknown[] = []): void => {
    const suiteFile = stringValue(suite.file) ?? inheritedFile;
    const suiteAnnotations = inheritedAnnotations.concat(asArray(suite.annotations));
    for (const rawSpec of asArray(suite.specs)) {
      const spec = asRecord(rawSpec);
      if (!spec) continue;
      const file = stringValue(spec.file) ?? suiteFile;
      const title = stringValue(spec.title);
      const annotations = suiteAnnotations.concat(asArray(spec.annotations));
      for (const rawTest of asArray(spec.tests)) {
        const test = asRecord(rawTest);
        if (!test || !title || !isProofTitle(title) || !isBrowserSpec(file)) continue;
        const project = stringValue(test.projectName) ?? stringValue(asRecord(test.project)?.name) ?? '';
        if (project !== 'chromium') continue;
        found.push({ title, file: normalise(file), projectName: project, status: statusOf(test, annotations.concat(asArray(test.annotations))), retry: retryOf(test), flaky: flakyOf(test) });
      }
    }
    for (const rawChild of asArray(suite.suites)) {
      const child = asRecord(rawChild);
      if (child) visitSuite(child, suiteFile, suiteAnnotations);
    }
  };
  for (const rawSuite of asArray(root?.suites)) {
    const suite = asRecord(rawSuite);
    if (suite) visitSuite(suite);
  }

  const byTitle = new Map<string, BrowserOutcome>();
  for (const outcome of found) {
    if (byTitle.has(outcome.title)) errors.push(`duplicate Chromium proof: ${outcome.title}`);
    else byTitle.set(outcome.title, outcome);
  }
  const outcomes = BROWSER_PROOFS.flatMap((title) => {
    const outcome = byTitle.get(title);
    if (!outcome) errors.push(`missing Chromium proof: ${title}`);
    return outcome ? [outcome] : [];
  });
  for (const outcome of outcomes) if (outcome.status === 'unknown') errors.push(`unknown outcome: ${outcome.title}`);
  for (const outcome of outcomes) {
    if (outcome.retry > 0) errors.push(`retry is not accepted: ${outcome.title}`);
    if (outcome.flaky) errors.push(`flaky is not accepted: ${outcome.title}`);
  }
  const stats = emptyStats();
  stats.chromium = found.length;
  stats.discovered = outcomes.length;
  for (const outcome of outcomes) {
    if (outcome.status === 'passed') stats.passed++;
    if (outcome.status === 'failed') stats.failed++;
    if (outcome.status === 'skipped') stats.skipped++;
    stats.retries += outcome.retry;
    if (outcome.flaky) stats.flaky++;
  }
  const verdict: BrowserVerdict = errors.length > 0 || stats.retries > 0 || stats.flaky > 0 || stats.discovered !== stats.expected
    ? 'notproven'
    : stats.failed + stats.skipped > 0 ? 'failing' : stats.passed === stats.expected ? 'proven' : 'notproven';
  return { outcomes, stats, errors: [...new Set(errors)], verdict };
};

const trackedFiles = (root: string): string[] => execFileSync('git', ['ls-files', '-z'], { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString().split('\0').filter(Boolean);
const relevant = (file: string): boolean => {
  const p = normalise(file);
  if (p === 'apps/web/src/generated/trust-checks.json' || p.startsWith('ops/e2e/evidence/')) return false;
  if (p.startsWith('docs/') || p.includes('/docs/') || p.endsWith('.md')) return false;
  return /\.(?:c|m)?tsx?|jsx?|json|ya?ml|sql|sh|py|html|css$/.test(p) || /(^|\/)(?:package\.json|tsconfig(?:\.[^/]+)?\.json|vitest\.config\.[^/]+|playwright\.config\.[^/]+)$/.test(p);
};
/** Digest of tracked runtime, test, and configuration files, excluding generated/circular evidence. */
export const computeCodeDigest = (root: string): string => {
  const hash = createHash('sha256');
  const repo = execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  const files = trackedFiles(repo).filter((file) => file === '.github/workflows/platform-ci.yml' || file === 'platform/Dockerfile' || (file.startsWith('platform/') && relevant(file.slice('platform/'.length))));
  for (const file of files.sort()) {
    hash.update(file);
    hash.update('\0');
    hash.update(readFileSync(resolve(repo, file)));
    hash.update('\0');
  }
  return hash.digest('hex');
};

export const stampBrowserEvidence = (rawReport: unknown, root: string, env: NodeJS.ProcessEnv = process.env, now = new Date()): BrowserEvidenceEnvelope => {
  const parsed = parsePlaywrightReport(rawReport);
  const sourceCommit = env.IOS_SOURCE_COMMIT || env.GITHUB_SHA || null;
  const errors = sourceCommit ? parsed.errors : [...parsed.errors, 'missing source commit'];
  return {
    version: 1,
    source: 'playwright',
    spec: BROWSER_SPEC,
    sourceCommit,
    runId: env.GITHUB_RUN_ID || null,
    codeDigest: computeCodeDigest(root),
    generatedAt: now.toISOString(),
    rawReport,
    outcomes: parsed.outcomes,
    stats: parsed.stats,
    errors: [...new Set(errors)],
  };
};

const sameJson = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const expectedStats = (outcomes: BrowserOutcome[]): BrowserStats => {
  const stats = emptyStats();
  stats.chromium = outcomes.length;
  stats.discovered = outcomes.length;
  for (const outcome of outcomes) {
    if (outcome.status === 'passed') stats.passed++;
    if (outcome.status === 'failed') stats.failed++;
    if (outcome.status === 'skipped') stats.skipped++;
    stats.retries += outcome.retry;
    if (outcome.flaky) stats.flaky++;
  }
  return stats;
};
const validOutcomeFields = (value: unknown): value is BrowserOutcome[] => {
  const outcomes = asArray(value);
  return outcomes.length === BROWSER_PROOFS.length && outcomes.every((raw) => {
    const o = asRecord(raw);
    const retry = numberValue(o?.retry);
    return !!o && typeof o.title === 'string' && isProofTitle(o.title) && typeof o.file === 'string' && isBrowserSpec(o.file) && o.projectName === 'chromium' && ['passed', 'failed', 'skipped'].includes(stringValue(o.status) ?? '') && retry !== null && Number.isInteger(retry) && retry >= 0 && typeof o.flaky === 'boolean';
  }) && new Set(outcomes.map((o) => asRecord(o)?.title)).size === BROWSER_PROOFS.length;
};
const knownCommit = (root: string, commit: string): boolean => {
  try {
    execFileSync('git', ['cat-file', '-e', `${commit}^{commit}`], { cwd: root, stdio: 'ignore' });
    return true;
  } catch { return false; }
};
const isAncestor = (root: string, source: string, current: string): boolean => {
  try {
    execFileSync('git', ['merge-base', '--is-ancestor', source, current], { cwd: root, stdio: 'ignore' });
    return true;
  } catch { return false; }
};
const evidenceLines = (outcomes: BrowserOutcome[]): string[] => outcomes.slice().sort((a, b) => a.title.localeCompare(b.title)).map((o) => `${BROWSER_SPEC} > ${o.title} [${o.status}] [live chromium]`);

/** Validate a stamped envelope against the current tracked source and turn it into trust-report evidence. */
export const assessBrowserEvidence = (value: unknown, root: string, expectedCommit: string | null = null): BrowserEvidenceAssessment => {
  const envelope = asRecord(value);
  if (!envelope || envelope.version !== 1 || envelope.source !== 'playwright' || envelope.spec !== BROWSER_SPEC) return { status: 'unverified', reason: 'missing or invalid browser evidence envelope', evidence: [] };
  if (typeof envelope.sourceCommit !== 'string' || !/^[0-9a-f]{40}$/.test(envelope.sourceCommit) || !knownCommit(root, envelope.sourceCommit)) return { status: 'unverified', reason: 'browser evidence has a missing or unknown source commit', evidence: [] };
  if (expectedCommit && /^[0-9a-f]{40}$/.test(expectedCommit) && !knownCommit(root, expectedCommit)) return { status: 'unverified', reason: 'current source commit is unknown', evidence: [] };
  if (expectedCommit && /^[0-9a-f]{40}$/.test(expectedCommit) && !isAncestor(root, envelope.sourceCommit, expectedCommit)) return { status: 'unverified', reason: 'browser evidence source commit is stale', evidence: [] };
  if (typeof envelope.runId !== 'string' || envelope.runId.length === 0) return { status: 'unverified', reason: 'browser evidence has no CI run id', evidence: [] };
  if (typeof envelope.codeDigest !== 'string' || !/^[0-9a-f]{64}$/.test(envelope.codeDigest) || envelope.codeDigest !== computeCodeDigest(root)) return { status: 'unverified', reason: 'browser evidence code digest is stale', evidence: [] };
  if (!Array.isArray(envelope.errors) || envelope.errors.length > 0) return { status: 'unverified', reason: 'browser evidence contains errors', evidence: [] };
  if (!validOutcomeFields(envelope.outcomes)) return { status: 'unverified', reason: 'browser evidence outcomes are incomplete or malformed', evidence: [] };
  const outcomes = envelope.outcomes as BrowserOutcome[];
  const stats = expectedStats(outcomes);
  if (!asRecord(envelope.stats) || !sameJson(envelope.stats, stats)) return { status: 'unverified', reason: 'browser evidence stats do not match its outcomes', evidence: [] };
  if (!Object.prototype.hasOwnProperty.call(envelope, 'rawReport')) return { status: 'unverified', reason: 'browser evidence has no raw Playwright report', evidence: [] };
  if (Object.prototype.hasOwnProperty.call(envelope, 'rawReport')) {
    const parsed = parsePlaywrightReport(envelope.rawReport);
    if (parsed.errors.length > 0 || !sameJson(parsed.outcomes, outcomes) || !sameJson(parsed.stats, stats)) return { status: 'unverified', reason: 'browser evidence raw report does not match its stamped outcomes', evidence: [] };
  }
  const evidence = evidenceLines(outcomes);
  if (stats.retries > 0 || stats.flaky > 0) return { status: 'unverified', reason: 'browser evidence contains a retry or flaky result', evidence };
  if (stats.failed + stats.skipped > 0) return { status: 'failing', reason: `${stats.failed + stats.skipped} of ${stats.expected} live Chromium proofs failed or were skipped`, evidence };
  if (stats.passed === stats.expected) return { status: 'proven', reason: `${stats.passed} live Chromium proofs passed`, evidence };
  return { status: 'unverified', reason: 'live Chromium proof set is incomplete', evidence };
};

const main = (): void => {
  if (process.env.GITHUB_ACTIONS !== 'true') throw new Error('browser-evidence.ts is a CI-only CLI (requires GITHUB_ACTIONS=true)');
  const args = process.argv.slice(2);
  const input = args.find((arg) => !arg.startsWith('--'));
  const out = args.find((arg) => arg.startsWith('--out='))?.slice('--out='.length) ?? '.reports/browser-evidence.json';
  if (!input) throw new Error('usage: tsx scripts/browser-evidence.ts <playwright-report.json> [--out=file]');
  const root = resolve(dirname(new URL(import.meta.url).pathname), '..');
  const envelope = stampBrowserEvidence(JSON.parse(readFileSync(resolve(input), 'utf8')) as unknown, root);
  mkdirSync(dirname(resolve(out)), { recursive: true });
  writeFileSync(resolve(out), `${JSON.stringify(envelope, null, 2)}\n`);
  console.log(`browser evidence ${envelope.stats.passed}/${envelope.stats.expected} passed -> ${out}`);
};
if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file://').href) main();
