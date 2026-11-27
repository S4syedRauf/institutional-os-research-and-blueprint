/**
 * ============================================================================
 *  NAVIGATION — institution-os sidebar (vertical AND horizontal nav, search)
 * ============================================================================
 *  Rendered by the Spike Admin sidebar unchanged: MenuItems.ts re-exports this
 *  array, so every Spike feature (captions, active tints, chips, disabled
 *  items, mini sidebar, horizontal layout, "Quick Page Links" search) works.
 *  Built screens have an href. Roadmap screens are `disabled` with a gate chip
 *  so users can see what is coming without dead links (blueprint v3 §2 gates).
 *  Customise: keep Solar names as string literals (offline icon bundler).
 * ----------------------------------------------------------------------------
 */
import type { MenuEntry } from '@/layouts/full/vertical/sidebar/MenuItems';

export const IOS_MENU: MenuEntry[] = [
  /* ── OVERVIEW ─────────────────────────────────────────────────────────── */
  { navlabel: true, id: 'cap-overview', subheader: 'Overview' },
  { id: 'overview', title: 'Overview', icon: 'solar:screencast-2-line-duotone', href: '/', color: 'primary' },

  /* ── ORGANISATION ─────────────────────────────────────────────────────── */
  { navlabel: true, id: 'cap-organisation', subheader: 'Organisation' },
  { id: 'org-structure', title: 'Structure', icon: 'solar:buildings-2-line-duotone', href: '/org/structure', color: 'info' },
  { id: 'people', title: 'People', icon: 'solar:users-group-rounded-line-duotone', href: '/people', color: 'success' },
  { id: 'relationships', title: 'Relationships', icon: 'solar:link-round-line-duotone', href: '/relationships', color: 'warning' },

  /* ── TRUST & SECURITY ─────────────────────────────────────────────────── */
  { navlabel: true, id: 'cap-trust', subheader: 'Trust & Security' },
  { id: 'access', title: 'Roles & Access', icon: 'solar:shield-user-line-duotone', href: '/access', color: 'primary' },
  { id: 'audit', title: 'Audit Ledger', icon: 'solar:history-line-duotone', href: '/audit', color: 'secondary' },

  /* ── ROADMAP (Gate 1 — replace the register) ──────────────────────────── */
  { navlabel: true, id: 'cap-gate1', subheader: 'Coming in Gate 1' },
  { id: 'attendance', title: 'Attendance', icon: 'solar:checklist-minimalistic-line-duotone', href: '/attendance', disabled: true, chip: 'Gate 1', chipColor: 'secondary', variant: 'outlined' },
  { id: 'classes', title: 'Classes', icon: 'solar:square-academic-cap-line-duotone', href: '/classes', disabled: true, chip: 'Gate 1', chipColor: 'secondary', variant: 'outlined' },
  { id: 'fees', title: 'Fees & Receipts', icon: 'solar:wallet-money-line-duotone', href: '/fees', disabled: true, chip: 'Gate 1', chipColor: 'secondary', variant: 'outlined' },
  { id: 'family-app', title: 'Family App', icon: 'solar:smartphone-line-duotone', href: '/family', disabled: true, chip: 'Gate 1', chipColor: 'secondary', variant: 'outlined' },

  /* ── ACCOUNT ──────────────────────────────────────────────────────────── */
  { navlabel: true, id: 'cap-account', subheader: 'Account' },
  { id: 'sign-in', title: 'Sign In', icon: 'solar:login-2-line-duotone', href: '/auth/sign-in', color: 'primary' },
];
