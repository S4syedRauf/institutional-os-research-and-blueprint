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
import dashboardsImages from '@/modules/dashboards/images';
import invoiceImages from '@/modules/invoice/images';
import accountPricingFaqImages from '@/modules/account-pricing-faq/images';
import userProfileImages from '@/modules/user-profile/images';
import userProfileV2Images from '@/modules/user-profile-v2/images';
import notesCalendarImages from '@/modules/notes-calendar/images';
import widgetsImages from '@/modules/widgets/images';
import formElementsImages from '@/modules/form-elements/images';
import formLayoutsImages from '@/modules/form-layouts/images';
import tablesImages from '@/modules/tables/images';
import reactTablesImages from '@/modules/react-tables/images';
import muiChartsImages from '@/modules/mui-charts/images';
import muiTreesImages from '@/modules/mui-trees/images';
import uiComponentsAImages from '@/modules/ui-components-a/images';
import uiComponentsBImages from '@/modules/ui-components-b/images';
import apexChartsImages from '@/modules/apex-charts/images';
import authImages from '@/modules/auth/images';
import frontendPagesImages from '@/modules/frontend-pages/images';
import materialmImages from '@/modules/materialm/images';

export const ALL_IMAGE_SPECS: ImageSpec[] = [
  ...shellImages,
  ...dashboardsImages,
  ...invoiceImages,
  ...accountPricingFaqImages,
  ...userProfileImages,
  ...userProfileV2Images,
  ...notesCalendarImages,
  ...widgetsImages,
  ...formElementsImages,
  ...formLayoutsImages,
  ...tablesImages,
  ...reactTablesImages,
  ...muiChartsImages,
  ...muiTreesImages,
  ...uiComponentsAImages,
  ...uiComponentsBImages,
  ...apexChartsImages,
  ...authImages,
  ...frontendPagesImages,
  ...materialmImages,
];

export const IMAGE_REGISTRY: Record<string, ImageSpec> = Object.fromEntries(
  ALL_IMAGE_SPECS.map((spec) => [spec.id, spec]),
);

export const getImageSpec = (id: string): ImageSpec | undefined => IMAGE_REGISTRY[id];
