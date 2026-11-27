/**
 * Header demo data — edit these arrays to change the dropdown contents.
 * [measured] texts copied verbatim from screenshots 147, 148 and 150.
 */
import { IOS_NOTIFICATIONS, IOS_PROFILE_LINKS } from '@/config/header';
import type { LanguageCode } from '@/config/theme.config';
import type { NavColor } from '../sidebar/MenuItems';

/* ── Notifications (bell) ─────────────────────────────────────────────── */
export interface NotificationItem {
  id: string;
  /** Image slot id (48px round avatar). */
  avatarSlot: string;
  title: string;
  subtitle: string;
}
/* institution-os: content lives in src/config/header.ts. */
export const NOTIFICATIONS: NotificationItem[] = IOS_NOTIFICATIONS;

/* ── Profile dropdown links ───────────────────────────────────────────── */
export interface ProfileLink {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  icon: `solar:${string}`;
  /** Tint of the 45px icon box (bg = color.light, icon = color.main). */
  color: NavColor;
}
export const PROFILE_LINKS: ProfileLink[] = IOS_PROFILE_LINKS;

/* ── Languages (flag button) ──────────────────────────────────────────── */
export interface LanguageOption {
  code: LanguageCode;
  label: string;
  /** Image slot id of the 20px round flag. */
  flagSlot: string;
}
export const LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English (UK)', flagSlot: 'shell.flag.en' },
  { code: 'zh', label: '中国人 (Chinese)', flagSlot: 'shell.flag.zh' },
  { code: 'fr', label: 'français (French)', flagSlot: 'shell.flag.fr' },
  { code: 'ar', label: 'عربي (Arabic)', flagSlot: 'shell.flag.ar' },
];
