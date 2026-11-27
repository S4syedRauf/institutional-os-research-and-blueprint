/**
 * Image slots used by the shared shell (header, sidebar, customizer).
 * Reference screenshots: 002, 003, 147, 148, 149, 150.
 */
import type { ImageSpec } from './imageSpec.types';

const avatar = (
  id: string,
  description: string,
  purpose: string,
  usedIn: string[],
  screenshots: string[],
  size: number,
): ImageSpec => ({
  id,
  kind: 'avatar',
  description,
  purpose,
  usedIn,
  screenshots,
  displaySize: { width: size, height: size },
  recommendedSize: { width: Math.max(160, size * 3), height: Math.max(160, size * 3) },
  aspectRatio: '1:1',
  formats: ['webp', 'png'],
  transparent: true,
  notes:
    '3D cartoon character, head & shoulders, centred, on a transparent background. Rendered inside a circle with a pale primary tint behind it.',
  suggestedPath: `public/images/shell/${id.split('.').slice(1).join('-')}.png`,
  // Sample art (circular crops of references 147/148) ships at this path —
  // overwrite the file with your own artwork to rebrand every usage.
  src: `/images/shell/${id.split('.').slice(1).join('-')}.png`,
  alt: description,
});

const flag = (id: string, country: string): ImageSpec => ({
  id,
  kind: 'flag',
  description: `${country} flag`,
  purpose: 'Language switcher (header) — current language button and dropdown rows.',
  usedIn: ['layouts/full/vertical/header/Language.tsx'],
  screenshots: ['150'],
  displaySize: { width: 20, height: 20 },
  recommendedSize: { width: 64, height: 64 },
  aspectRatio: '1:1',
  formats: ['svg', 'png'],
  transparent: true,
  notes: 'Circular flag icon. Simple round SVG flags ship in public/images/flags — overwrite them to restyle.',
  suggestedPath: `public/images/flags/${id.split('.').pop()}.svg`,
  src: `/images/flags/${id.split('.').pop()}.svg`,
  alt: `${country} flag`,
});

const shellImages: ImageSpec[] = [
  avatar(
    'shell.user.avatar',
    'Signed-in user (Mike Nielsen) — 3D character with cap and glasses',
    'Header profile button (40px), profile dropdown (95px) and sidebar profile card (40px).',
    ['layouts/full/vertical/header/Profile.tsx', 'layouts/full/vertical/sidebar/SidebarProfile.tsx'],
    ['002', '003', '147'],
    95,
  ),
  avatar('shell.notifications.user1', 'Roman — bearded man, orange background', 'Notification row avatar (48px).', ['layouts/full/vertical/header/Notifications.tsx'], ['148'], 48),
  avatar('shell.notifications.user2', 'Salma — man with glasses, peach background', 'Notification row avatar (48px).', ['layouts/full/vertical/header/Notifications.tsx'], ['148'], 48),
  avatar('shell.notifications.user3', 'Payment — person on blue background', 'Notification row avatar (48px).', ['layouts/full/vertical/header/Notifications.tsx'], ['148'], 48),
  avatar('shell.notifications.user4', 'Jolly — woman with yellow hair, lilac background', 'Notification row avatar (48px).', ['layouts/full/vertical/header/Notifications.tsx'], ['148'], 48),
  avatar('shell.notifications.user5', 'Roman (repeat) — bearded man', 'Notification row avatar (48px).', ['layouts/full/vertical/header/Notifications.tsx'], ['148'], 48),
  flag('shell.flag.en', 'United Kingdom'),
  flag('shell.flag.zh', 'China'),
  flag('shell.flag.fr', 'France'),
  flag('shell.flag.ar', 'Saudi Arabia'),
  {
    id: 'shell.cart.empty',
    kind: 'illustration',
    description: 'Flat illustration: woman looking into an empty shopping basket with a question-mark speech bubble',
    purpose: 'Empty state of the Shopping Cart drawer (header cart icon).',
    usedIn: ['layouts/full/vertical/header/Cart.tsx'],
    screenshots: ['149'],
    displaySize: { width: 200, height: 165 },
    recommendedSize: { width: 600, height: 495 },
    aspectRatio: '40:33',
    formats: ['svg', 'webp', 'png'],
    transparent: true,
    notes: 'Use brand primary + one accent colour. Keep generous whitespace; drawer is 320px wide.',
    suggestedPath: 'public/images/shell/cart-empty.svg',
    // Sample: 184×162 PNG crop of reference 149 (outer white made transparent).
    src: '/images/shell/cart-empty.png',
    alt: 'Empty shopping cart',
  },
];

export default shellImages;
