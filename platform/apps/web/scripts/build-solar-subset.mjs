#!/usr/bin/env node
/**
 * ============================================================================
 *  build-solar-subset.mjs — bundle ONLY the Solar icons the code uses
 * ============================================================================
 *  The reference UI uses Iconify "Solar" icons (sidebar, header, customizer,
 *  most cards). Loading them from the Iconify API at runtime would break
 *  offline use, and bundling all 9,700 icons would add ~13 MB. Instead this
 *  script:
 *
 *    1. scans src/ for every string literal like  "solar:widget-add-line-duotone"
 *    2. extracts those icons from @iconify-json/solar (dev dependency)
 *    3. writes src/icons/solar/solar-subset.json (committed, ~tens of KB)
 *
 *  src/icons/solar/SolarIcon.tsx registers the subset with Iconify at start-up,
 *  so <SolarIcon icon="solar:…"/> renders instantly and offline.
 *
 *  Runs automatically before `npm run dev` and `npm run build`
 *  (see "predev"/"prebuild" in package.json). Run manually:
 *      npm run icons:solar
 *
 *  Browse all Solar names: https://icon-sets.iconify.design/solar/
 * ----------------------------------------------------------------------------
 */
import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getIcons } from '@iconify/utils';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const OUT = join(SRC, 'icons', 'solar', 'solar-subset.json');
const USAGE_OUT = join(ROOT, 'icons', 'solar-usage.json');

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return walk(p);
    return /\.(tsx?|jsx?)$/.test(name) ? [p] : [];
  });

const RE = /["'`]solar:([a-z0-9]+(?:-[a-z0-9]+)*)["'`]/g;
let lastSignature = '';

/**
 * Scan src/, write the subset + usage map. Returns `true` when the subset
 * changed (used by the Vite plugin to avoid needless reloads).
 */
export function buildSolarSubset({ quiet = false } = {}) {
  const usage = new Map(); // name -> Set(files)
  for (const file of walk(SRC)) {
    const text = readFileSync(file, 'utf8');
    for (const m of text.matchAll(RE)) {
      if (!usage.has(m[1])) usage.set(m[1], new Set());
      usage.get(m[1]).add(relative(ROOT, file));
    }
  }
  const names = [...usage.keys()].sort();
  const signature = names.join(',');
  if (signature === lastSignature) return false;
  lastSignature = signature;

  const full = JSON.parse(readFileSync(join(ROOT, 'node_modules/@iconify-json/solar/icons.json'), 'utf8'));
  const subset = getIcons(full, names, true);
  const missing = names.filter((n) => !subset?.icons?.[n] && !subset?.aliases?.[n]);

  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(subset) + '\n');
  mkdirSync(dirname(USAGE_OUT), { recursive: true });
  writeFileSync(
    USAGE_OUT,
    JSON.stringify(Object.fromEntries(names.map((n) => [`solar:${n}`, [...usage.get(n)].sort()])), null, 2) + '\n',
  );
  if (!quiet) console.log(`[icons:solar] ${names.length} Solar icons bundled → ${relative(ROOT, OUT)}`);
  if (missing.length) console.warn(`[icons:solar] WARNING – not found in @iconify-json/solar: ${missing.join(', ')}`);
  return true;
}

/** Vite plugin: rebuild the subset when source files change during `npm run dev`. */
export function solarSubsetPlugin() {
  return {
    name: 'solar-subset',
    buildStart() {
      buildSolarSubset({ quiet: true });
    },
    handleHotUpdate(ctx) {
      if (/\.(tsx?|jsx?)$/.test(ctx.file) && ctx.file.startsWith(SRC)) buildSolarSubset();
    },
  };
}

// CLI usage: node scripts/build-solar-subset.mjs
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) buildSolarSubset();
