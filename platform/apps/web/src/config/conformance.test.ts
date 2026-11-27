/**
 * conformance.test.ts — Spike Admin UI System rules (AGENT_GUIDE §3) as tests.
 * ----------------------------------------------------------------------------
 * Scans the institution-os owned UI source (not the vendored Spike core, which
 * is kept verbatim) and fails on any rule break:
 *   • images only through <ImageSlot id>, and every id has a registered spec;
 *   • registered institution-os images exist on disk and are original SVG art
 *     (no template raster crops);
 *   • every Solar icon name used anywhere in src/ is in the offline subset;
 *   • colours only from theme palette keys (no hex / rgb literals);
 *   • icons only via '@/icons' (no direct icon-library imports);
 *   • every file starts with a header comment.
 */
import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { IMAGE_REGISTRY } from '@/assets/imageRegistry';

/* Vitest runs with cwd = apps/web (pnpm --filter @ios/web test); under jsdom import.meta.url is not a file URL. */
const ROOT = resolve(process.cwd());
if (JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).name !== '@ios/web') {
  throw new Error(`conformance.test.ts must run from apps/web, cwd is ${ROOT}`);
}
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
const isSource = (f: string) => /\.(ts|tsx)$/.test(f) && !/\.d\.ts$/.test(f);
const OWNED_DIRS = ['src/modules', 'src/components/ios', 'src/data-access', 'src/test'];
const OWNED_FILES = ['src/config/navigation.ts', 'src/config/header.ts', 'src/icons/custom/IosLogoMark.tsx'];
const owned = [
  ...OWNED_DIRS.flatMap((d) => walk(join(ROOT, d))),
  ...OWNED_FILES.map((f) => join(ROOT, f)),
].filter(isSource);
const allSrc = walk(join(ROOT, 'src')).filter(isSource);
const read = (f: string) => readFileSync(f, 'utf8');
/** Source text without block and line comments (so documentation examples do not count). */
const code = (f: string) => read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
const rel = (f: string) => relative(ROOT, f);

describe('Spike conformance: images', () => {
  it('registers a spec for every ImageSlot id and image slot in config', () => {
    const ids = new Set<string>();
    for (const f of allSrc) {
      const text = code(f);
      for (const m of text.matchAll(/<ImageSlot[^>]*\bid="([^"]+)"/g)) ids.add(m[1]!);
      for (const m of text.matchAll(/\b(?:avatarSlot|flagSlot):\s*'([^']+)'/g)) ids.add(m[1]!);
    }
    expect(ids.size).toBeGreaterThan(5);
    expect([...ids].filter((id) => !IMAGE_REGISTRY[id])).toEqual([]);
  });

  it('serves institution-os images as original SVG files that exist', () => {
    const ours = Object.values(IMAGE_REGISTRY).filter((s) => /^(ios-|shell\.(user|notifications)\.)/.test(s.id));
    expect(ours.length).toBeGreaterThan(5);
    for (const spec of ours) {
      expect(spec.src, spec.id).toMatch(/\.svg$/);
      expect(existsSync(join(ROOT, 'public', spec.src!)), spec.src).toBe(true);
    }
  });

  it('references no raster images from owned code', () => {
    const offenders = owned.filter((f) => /\.(png|jpe?g|webp|gif)\b/i.test(code(f))).map(rel);
    expect(offenders).toEqual([]);
  });
});

describe('Spike conformance: icons', () => {
  it('bundles every Solar icon name used in src/', () => {
    const subset = JSON.parse(read(join(ROOT, 'src/icons/solar/solar-subset.json'))) as {
      icons?: Record<string, unknown>;
      aliases?: Record<string, unknown>;
    };
    const used = new Set<string>();
    for (const f of allSrc) for (const m of code(f).matchAll(/['"`]solar:([a-z0-9-]+)['"`]/g)) used.add(m[1]!);
    expect(used.size).toBeGreaterThan(10);
    expect([...used].filter((n) => !subset.icons?.[n] && !subset.aliases?.[n])).toEqual([]);
  });

  it('imports icons only via @/icons in owned code', () => {
    const offenders = owned
      .filter((f) => /from ['"](@iconify\/react|@tabler\/icons-react|@mui\/icons-material)['"/]/.test(read(f)))
      .map(rel);
    expect(offenders).toEqual([]);
  });
});

describe('Spike conformance: theme and files', () => {
  it('uses theme palette keys, never colour literals, in owned code', () => {
    const literal = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/;
    /* Copied verbatim from Spike patterns: AuthShell card boxShadow (modules/auth/components/AuthShell.tsx)
       and the white glyph fill of the logo mark (icons/custom/SpikeLogoMark.tsx uses #FFFFFF the same way). */
    const UPSTREAM_PATTERN = ['src/modules/ios-auth/components/AuthShell.tsx', 'src/icons/custom/IosLogoMark.tsx'];
    const offenders = owned
      .filter((f) => !/\.test\.tsx?$/.test(f) && literal.test(code(f)))
      .map(rel)
      .filter((f) => !UPSTREAM_PATTERN.includes(f));
    expect(offenders).toEqual([]);
  });

  it('starts every owned file with a header comment', () => {
    const offenders = owned.filter((f) => !/^\s*(\/\*\*|\/\/)/.test(read(f))).map(rel);
    expect(offenders).toEqual([]);
  });
});
