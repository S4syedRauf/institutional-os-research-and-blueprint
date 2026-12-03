/** Validate this job's fresh raw Playwright report; no committed envelope or source fingerprint. */
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parsePlaywrightReport, type BrowserParseResult } from './browser-evidence.js';

export const assertBrowserSignIn = (rawReport: unknown): BrowserParseResult => {
  const result = parsePlaywrightReport(rawReport);
  if (result.verdict !== 'proven') {
    throw new Error(`browser-signin refused: ${result.stats.passed}/${result.stats.expected} passed; failed=${result.stats.failed} skipped=${result.stats.skipped}; ${result.errors.join('; ')}`);
  }
  return result;
};

const main = (): void => {
  const args = process.argv.slice(2);
  if (args.length !== 1) throw new Error('usage: browser-signin-check.ts <fresh-playwright-report.json>');
  const result = assertBrowserSignIn(JSON.parse(readFileSync(args[0], 'utf8')) as unknown);
  console.log(`ACCEPTANCE: browser-signin = proven; Chromium ${result.stats.passed}/${result.stats.expected}; failed/skipped/retry/flaky=0`);
};
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
