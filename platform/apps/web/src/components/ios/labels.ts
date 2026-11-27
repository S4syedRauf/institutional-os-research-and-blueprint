/**
 * Labels and tones for schema enums — one place so every screen says the
 * same thing in the same colour.
 * Customise: change wording here; tones must be palette keys (CONVENTIONS §5).
 */
import type { AccountKind, OrgKind, RelationName, RoleName } from '@/data-access/types';
import type { Tone } from './index';

export const ORG_KIND: Record<OrgKind, { label: string; tone: Tone; icon: `solar:${string}` }> = {
  group: { label: 'Group', tone: 'primary', icon: 'solar:buildings-2-line-duotone' },
  institution: { label: 'Institution', tone: 'success', icon: 'solar:square-academic-cap-line-duotone' },
  campus: { label: 'Campus', tone: 'warning', icon: 'solar:buildings-line-duotone' },
  unit: { label: 'Unit', tone: 'info', icon: 'solar:home-2-line-duotone' },
};

export const ACCOUNT_KIND: Record<AccountKind, { label: string; tone: Tone }> = {
  staff: { label: 'Staff', tone: 'primary' },
  guardian: { label: 'Guardian', tone: 'warning' },
  student: { label: 'Student', tone: 'success' },
  support: { label: 'Vendor support', tone: 'error' },
  service: { label: 'Service', tone: 'secondary' },
};

export const ROLE: Record<RoleName, { label: string; tone: Tone; admin: boolean }> = {
  group_admin: { label: 'Group Admin', tone: 'primary', admin: true },
  institution_admin: { label: 'Institution Admin', tone: 'primary', admin: true },
  campus_admin: { label: 'Campus Admin', tone: 'primary', admin: true },
  it_admin: { label: 'IT Admin', tone: 'info', admin: true },
  principal: { label: 'Principal', tone: 'success', admin: false },
  bursar: { label: 'Bursar', tone: 'warning', admin: false },
  teacher: { label: 'Teacher', tone: 'success', admin: false },
  office_staff: { label: 'Office Staff', tone: 'secondary', admin: false },
  warden: { label: 'Warden', tone: 'warning', admin: false },
  auditor: { label: 'Auditor', tone: 'error', admin: false },
};

export const RELATION: Record<RelationName, { label: string; tone: Tone }> = {
  guardian_of: { label: 'Guardian of', tone: 'warning' },
  teacher_of: { label: 'Teacher of', tone: 'success' },
  warden_of: { label: 'Warden of', tone: 'info' },
  mentor_of: { label: 'Mentor of', tone: 'primary' },
  designated_lead_for: { label: 'Designated lead for', tone: 'error' },
};

/** "27 Nov 2026, 05:20" in the viewer's locale-neutral style. */
export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
