/**
 * ============================================================================
 *  IMAGE REGISTRY — every image slot used by the UI system, keyed by id.
 * ============================================================================
 *  Specs live next to the code that uses them (src/modules/<id>/images.ts and
 *  src/assets/shellImages.ts). This file only merges them.
 *  Run `npm run docs:images` to regenerate docs/IMAGE_SPECIFICATIONS.md.
 */
import type { ImageSpec } from './imageSpec.types';
import shellImages from './shellImages';
/* institution-os modules (Spike demo modules are not shipped; see SPIKE-PROVENANCE.md). */
import iosOverviewImages from '@/modules/ios-overview/images';
import iosOrgImages from '@/modules/ios-org/images';
import iosPeopleImages from '@/modules/ios-people/images';
import iosAccessImages from '@/modules/ios-access/images';
import iosAuditImages from '@/modules/ios-audit/images';
import iosAuthImages from '@/modules/ios-auth/images';

export const ALL_IMAGE_SPECS: ImageSpec[] = [
  ...shellImages,
  ...iosOverviewImages,
  ...iosOrgImages,
  ...iosPeopleImages,
  ...iosAccessImages,
  ...iosAuditImages,
  ...iosAuthImages,

];

export const IMAGE_REGISTRY: Record<string, ImageSpec> = Object.fromEntries(
  ALL_IMAGE_SPECS.map((spec) => [spec.id, spec]),
);

export const getImageSpec = (id: string): ImageSpec | undefined => IMAGE_REGISTRY[id];
