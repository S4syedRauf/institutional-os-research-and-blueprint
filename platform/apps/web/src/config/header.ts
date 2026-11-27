/**
 * Header dropdown content — institution-os.
 * ----------------------------------------------------------------------------
 * Re-exported by the Spike header (layouts/full/vertical/header/data.ts), so
 * the bell and profile dropdowns keep their Spike geometry and behaviour.
 * Notifications are trust-relevant events from the audit ledger (demo text
 * until the notification service exists). Avatars are original initial-SVGs
 * in public/images/shell/ (no template artwork is shipped).
 * Customise: edit these arrays; icons must be Solar string literals.
 */
import type { NotificationItem, ProfileLink } from '@/layouts/full/vertical/header/data';

export const IOS_NOTIFICATIONS: NotificationItem[] = [
  { id: 'n1', avatarSlot: 'shell.notifications.user1', title: 'Nandini Ghosh granted Auditor', subtitle: 'Valid until 31 Mar 2027' },
  { id: 'n2', avatarSlot: 'shell.notifications.user2', title: 'Audit chain verified', subtitle: '14 events, no gaps' },
  { id: 'n3', avatarSlot: 'shell.notifications.user3', title: 'Restricted field read', subtitle: 'Ravi Kumar · date of birth · purpose logged' },
  { id: 'n4', avatarSlot: 'shell.notifications.user4', title: '26 people imported', subtitle: 'Joseph Mathew · CSV migration' },
  { id: 'n5', avatarSlot: 'shell.notifications.user5', title: 'Guardian link added', subtitle: 'Imran Khan → Zara Khan' },
];

export const IOS_PROFILE_LINKS: ProfileLink[] = [
  { id: 'p1', title: 'My Access', subtitle: 'Roles and scopes', href: '/access', icon: 'solar:shield-user-line-duotone', color: 'primary' },
  { id: 'p2', title: 'Audit Ledger', subtitle: 'Who did what, when', href: '/audit', icon: 'solar:history-line-duotone', color: 'success' },
  { id: 'p3', title: 'People', subtitle: 'Directory', href: '/people', icon: 'solar:users-group-rounded-line-duotone', color: 'error' },
];
