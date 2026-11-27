/**
 * ============================================================================
 *  SIDEBAR MENU  —  single source of truth for vertical AND horizontal nav
 * ============================================================================
 *  Every entry below was read from the reference screenshots:
 *    • labels / order / badges        → sidebar captures 002, 006-010, 017, 020, 065, 084, 096-097, 108
 *    • icons                          → identified with scripts/dev/icon_match.py (Solar icon set)
 *    • `color` (active pill tint)     → sampled pixel colours of the active pill
 *      e.g. Dashboard 1 = primary (#E5F3FB bg / #0085DB text), Users v2 = success,
 *      Invoice = warning, Account Setting = secondary (neutral grey) …
 *
 *  HOW TO EDIT
 *  -----------
 *  • Add a page: add `{ id, title, icon, href }` in the right section.
 *  • Group pages: give an item `children` (renders a collapsible group).
 *  • Section caption: `{ navlabel: true, subheader: 'Apps' }`.
 *  • Active tint: `color: 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info'`.
 *      activeText: 'accent'  (default) → label + icon use the accent colour
 *      activeText: 'icon'    → only the icon is tinted, label stays text.primary
 *      activeText: 'neutral' → label + icon stay text.primary (MUI Charts / Trees / React Table)
 *  • Badge: `chip: '2', chipColor: 'secondary'`; outlined badge: `variant: 'outlined'`.
 *  • Second line: `subtitle: 'This is the sutitle'` (sic — matches the reference).
 *  • `disabled: true` greys the item out; `external: true` opens in a new tab.
 *  • Icons: any Solar name (https://icon-sets.iconify.design/solar/) — keep it a
 *    string literal so the offline icon bundler picks it up.
 * ----------------------------------------------------------------------------
 */

import { IOS_MENU } from '@/config/navigation';
export type NavColor = 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info';

export interface NavItemDef {
  id: string;
  title: string;
  icon?: `solar:${string}`;
  href?: string;
  children?: NavItemDef[];
  color?: NavColor;
  activeText?: 'accent' | 'icon' | 'neutral';
  chip?: string;
  chipColor?: NavColor;
  variant?: 'filled' | 'outlined';
  subtitle?: string;
  disabled?: boolean;
  external?: boolean;
}

export interface NavCaptionDef {
  navlabel: true;
  id: string;
  subheader: string;
}

export type MenuEntry = NavItemDef | NavCaptionDef;

export const isCaption = (e: MenuEntry): e is NavCaptionDef => 'navlabel' in e;

/* institution-os: the menu content lives in src/config/navigation.ts. */
const MenuItems: MenuEntry[] = IOS_MENU;

export default MenuItems;

/* ── Utilities shared by the sidebar, horizontal nav and header search ─── */

/** Flatten all leaf items (with href) — used by the "Quick Page Links" search. */
export const flattenMenu = (entries: MenuEntry[] = MenuItems): NavItemDef[] =>
  entries.flatMap((e) => (isCaption(e) ? [] : e.children ? flattenMenu(e.children) : e.href ? [e] : []));

/** True when `item` (or one of its descendants) matches the current path. */
export const isItemActive = (item: NavItemDef, pathname: string): boolean => {
  if (item.href && !item.external) {
    if (item.href === '/') return pathname === '/';
    if (pathname === item.href || pathname.startsWith(item.href + '/')) return true;
  }
  return !!item.children?.some((c) => isItemActive(c, pathname));
};
