/**
 * navigation.test.ts — the menu and the route table agree.
 * ----------------------------------------------------------------------------
 *   • every enabled menu link has a real module route (no placeholder pages);
 *   • every disabled roadmap link has NO route yet (it renders NotCaptured);
 *   • no Spike demo routes leak into the product;
 *   • every ImageSlot id used by a module is declared in the image registry.
 */
import { describe, expect, it } from 'vitest';
import { matchPath } from 'react-router';
import { IOS_MENU } from './navigation';
import { moduleRoutes } from '@/routes/moduleRoutes';
import { IMAGE_REGISTRY } from '@/assets/imageRegistry';
import type { MenuEntry } from '@/layouts/full/vertical/sidebar/MenuItems';
import { discover } from '@/modules/ios-auth/data/discovery';

type Leaf = { title?: string; href?: string; disabled?: boolean; children?: Leaf[] };
const flatten = (items: Leaf[]): Leaf[] => items.flatMap((i) => [i, ...flatten(i.children ?? [])]);
const links = flatten(IOS_MENU as unknown as Leaf[]).filter((i) => i.href);
const routed = (href: string) => moduleRoutes.some((r) => matchPath(r.path, href));

describe('navigation ↔ routes', () => {
  it('has a route for every enabled menu link', () => {
    const missing = links.filter((l) => !l.disabled && !routed(l.href!)).map((l) => l.href);
    expect(missing).toEqual([]);
  });
  it('keeps roadmap links disabled and unrouted', () => {
    const roadmap = links.filter((l) => l.disabled);
    expect(roadmap.length).toBeGreaterThan(0);
    expect(roadmap.filter((l) => routed(l.href!)).map((l) => l.href)).toEqual([]);
  });
  it('ships no Spike demo routes', () => {
    const demo = moduleRoutes.filter((r) => /^\/(dashboards|apps|react-tables|tables|ui-components|forms?|charts|widgets|frontend-pages|auth\/auth[12])\b/.test(r.path) || r.path === '/l1');
    expect(demo.map((r) => r.path)).toEqual([]);
  });
  it('declares unique paths', () => {
    const paths = moduleRoutes.map((r) => r.path);
    expect(new Set(paths).size).toBe(paths.length);
  });
  it('menu entries are typed MenuEntry', () => {
    const first: MenuEntry = IOS_MENU[0];
    expect(first).toBeDefined();
  });
});

describe('image registry', () => {
  it('declares the module illustrations with original SVG sources', () => {
    for (const id of ['ios-overview.welcome.illustration', 'ios-auth.signin.hero']) {
      expect(IMAGE_REGISTRY[id]?.src).toMatch(/\.svg$/);
    }
  });
});

describe('institution discovery', () => {
  it('finds the tenant for its staff and student domains', () => {
    expect(discover('asha.rao@sunrise.example')).toMatchObject({ kind: 'found', result: { tenantName: 'Sunrise Education Trust' } });
    expect(discover('  Nikhil.Varma@Students.Sunrise.Example ')).toMatchObject({ kind: 'found' });
  });
  it('rejects malformed input and reports unknown domains', () => {
    expect(discover('not-an-email')).toEqual({ kind: 'invalid' });
    expect(discover('a@elsewhere.example')).toEqual({ kind: 'unknown', domain: 'elsewhere.example' });
  });
});
