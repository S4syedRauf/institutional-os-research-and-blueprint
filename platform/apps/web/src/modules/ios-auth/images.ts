/**
 * Image slots — module: ios-auth.
 * ----------------------------------------------------------------------------
 * Declares every ImageSlot this module renders (Spike AGENT_GUIDE §3: images only via <ImageSlot id>). All art is original SVG, no template crops.
 * Customise: replace the file at `suggestedPath`, keep the id stable.
 */
import type { ImageSpec } from '@/assets/imageSpec.types';
const images: ImageSpec[] = [
  {
    id: 'ios-auth.signin.hero',
    kind: 'illustration',
    description: 'Laptop with a green check shield and a key (original institution-os art)',
    purpose: 'Hero artwork on the start column of the sign-in card',
    usedIn: ['src/modules/ios-auth/components/AuthShell.tsx'],
    screenshots: [],
    displaySize: { width: 450, height: 415 },
    recommendedSize: { width: 900, height: 830 },
    aspectRatio: '13:12',
    formats: ['svg', 'webp', 'png'],
    transparent: true,
    notes: 'Same 13:12 frame as the Spike auth hero; transparent background.',
    suggestedPath: 'public/images/ios-auth/signin-hero.svg',
    src: '/images/ios-auth/signin-hero.svg',
    alt: 'Secure institution sign-in illustration',
  },
];
export default images;
