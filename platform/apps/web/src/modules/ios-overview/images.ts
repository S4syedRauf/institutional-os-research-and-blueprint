/**
 * Image slots — module: ios-overview.
 * ----------------------------------------------------------------------------
 * Declares every ImageSlot this module renders (Spike AGENT_GUIDE §3: images only via <ImageSlot id>). All art is original SVG, no template crops.
 * Customise: replace the file at `suggestedPath`, keep the id stable.
 */
import type { ImageSpec } from '@/assets/imageSpec.types';
const images: ImageSpec[] = [
  {
    id: 'ios-overview.welcome.illustration',
    kind: 'illustration',
    description: 'Flat campus buildings with a check-mark shield (original institution-os art)',
    purpose: 'Decorative artwork in the Welcome card, end side',
    usedIn: ['src/modules/ios-overview/pages/OverviewPage.tsx'],
    screenshots: [],
    displaySize: { width: 150, height: 106 },
    recommendedSize: { width: 300, height: 212 },
    aspectRatio: '24:17',
    formats: ['svg', 'webp', 'png'],
    transparent: true,
    notes: 'Palette-matched flat SVG; keep transparent background so dark mode works.',
    suggestedPath: 'public/images/ios-overview/welcome.svg',
    src: '/images/ios-overview/welcome.svg',
    alt: 'Campus buildings with a security shield',
  },
];
export default images;
