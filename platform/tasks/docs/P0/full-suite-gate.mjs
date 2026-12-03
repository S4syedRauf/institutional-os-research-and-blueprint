#!/usr/bin/env node
/** Finite P0 acceptance capture. Serial DB suites, no retry or omitted run. */
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, openSync, closeSync } from 'node:fs';
import { resolve, join } from 'node:path';

const root = resolve(process.argv[2] ?? '/home/ubuntu/newrepo/platform');
const out = resolve(process.argv[3] ?? '/home/ubuntu/institutionos-review/p0/stability');
mkdirSync(out, { recursive: true });
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const repo = git('rev-parse', '--show-toplevel');
const files = git('-C', repo, 'ls-files', '-z').split('\0').filter(Boolean).filter(p => !p.endsWith('.md') && !p.startsWith('docs/') && !p.includes('/docs/'));
const hashes = () => Object.fromEntries(files.map(p => [p, createHash('sha256').update(readFileSync(join(repo, p))).digest('hex')]));
const fixed = hashes();
const unchanged = () => {
  if (JSON.stringify(hashes()) !== JSON.stringify(fixed)) throw new Error('Tracked non-documentation code/config/cache changed during acceptance streak');
};
writeFileSync(join(out, 'fixed-source-hashes.json'), JSON.stringify({ sourceCommit: git('rev-parse', 'HEAD'), hashes: fixed }, null, 2) + '\n');
const summary = [];
for (let n = 1; n <= 10; n++) {
  unchanged();
  const run = join(out, `run-${String(n).padStart(2, '0')}`);
  mkdirSync(run);
  const commands = [
    ['pnpm', ['exec', 'vitest', 'run', '--reporter=verbose', '--reporter=json', `--outputFile.json=${join(run, 'root.json')}`], 'root'],
    ['pnpm', ['--filter', '@ios/web', 'exec', 'vitest', 'run', '--reporter=verbose', '--reporter=json', `--outputFile.json=${join(run, 'web.json')}`], 'web'],
    ['pnpm', ['exec', 'tsx', 'scripts/trust-report.ts', join(run, 'root.json'), join(run, 'web.json'), `--out=${join(run, 'trust.json')}`], 'trust'],
  ];
  const exits = {};
  console.log(`P0 RUN ${n}/10 START ${new Date().toISOString()}`);
  for (const [bin, args, label] of commands) {
    writeFileSync(join(run, `${label}-command.json`), JSON.stringify([bin, ...args]) + '\n');
    const fd = openSync(join(run, `${label}.log`), 'w');
    const result = spawnSync(bin, args, { cwd: root, env: { ...process.env, IOS_RESTORE_DIAGNOSTICS_DIR: run }, stdio: ['ignore', fd, fd], timeout: 900000 });
    closeSync(fd);
    exits[label] = result.status;
    console.log(`P0 RUN ${n} ${label.toUpperCase()} exit=${result.status}`);
  }
  const rootReport = JSON.parse(readFileSync(join(run, 'root.json'), 'utf8'));
  const webReport = JSON.parse(readFileSync(join(run, 'web.json'), 'utf8'));
  const trust = JSON.parse(readFileSync(join(run, 'trust.json'), 'utf8'));
  const browser = trust.checks.find(c => c.id === 'browser-signin');
  const item = { run: n, exits, root: { passed: rootReport.numPassedTests, failed: rootReport.numFailedTests, skipped: rootReport.numPendingTests }, web: { passed: webReport.numPassedTests, failed: webReport.numFailedTests, skipped: webReport.numPendingTests }, trust: trust.totals, browser: { status: browser.status, matched: browser.matched } };
  summary.push(item);
  writeFileSync(join(run, 'execution.json'), JSON.stringify(item, null, 2) + '\n');
  writeFileSync(join(out, 'RUN-LEDGER.json'), JSON.stringify(summary, null, 2) + '\n');
  unchanged();
  console.log(`P0 RUN ${n} RESULT ${JSON.stringify(item)}`);
  if (Object.values(exits).some(x => x !== 0) || rootReport.numFailedTests || webReport.numFailedTests || rootReport.numPendingTests || webReport.numPendingTests || trust.totals.proven !== 12 || trust.totals.failing !== 0 || trust.totals.unverified !== 3 || browser.status !== 'proven') throw new Error(`P0 gate failed at run ${n}; no retry or omitted record`);
}
unchanged();
console.log('P0 TEN-CONSECUTIVE-FULL-SUITES GATE PASSED; not a merge or production verdict.');
