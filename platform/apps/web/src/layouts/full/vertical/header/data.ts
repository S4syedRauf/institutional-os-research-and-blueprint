/**
 * Header demo data — edit these arrays to change the dropdown contents.
 * [measured] texts copied verbatim from screenshots 147, 148 and 150.
 */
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
export const NOTIFICATIONS: NotificationItem[] = [
  { id: 'n1', avatarSlot: 'shell.notifications.user1', title: 'Roman Joined the Team!', subtitle: 'Congratulate him' },
  { id: 'n2', avatarSlot: 'shell.notifications.user2', title: 'New message received', subtitle: 'Salma sent you new message' },
  { id: 'n3', avatarSlot: 'shell.notifications.user3', title: 'New Payment received', subtitle: 'Check your earnings' },
  { id: 'n4', avatarSlot: 'shell.notifications.user4', title: 'Jolly completed tasks', subtitle: 'Assign her new tasks' },
  { id: 'n5', avatarSlot: 'shell.notifications.user5', title: 'Roman Joined the Team!', subtitle: 'Congratulate him' },
];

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
export const PROFILE_LINKS: ProfileLink[] = [
  { id: 'p1', title: 'My Profile', subtitle: 'Account Settings', href: '/apps/user-profile/profile', icon: 'solar:wallet-2-line-duotone', color: 'primary' },
  { id: 'p2', title: 'My Inbox', subtitle: 'Messages & Emails', href: '/apps/email', icon: 'solar:shield-minimalistic-line-duotone', color: 'success' },
  { id: 'p3', title: 'My Tasks', subtitle: 'To-do and Daily Tasks', href: '/apps/kanban', icon: 'solar:card-2-line-duotone', color: 'error' },
];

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
