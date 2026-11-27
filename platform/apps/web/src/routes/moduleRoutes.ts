/**
 * Module route registry (auto-generated list — one import per module).
 * To add a new module: create src/modules/<id>/routes.tsx and add it here.
 */
import type { AppRoute } from './types';
import dashboardsRoutes from '@/modules/dashboards/routes';
import invoiceRoutes from '@/modules/invoice/routes';
import accountPricingFaqRoutes from '@/modules/account-pricing-faq/routes';
import userProfileRoutes from '@/modules/user-profile/routes';
import userProfileV2Routes from '@/modules/user-profile-v2/routes';
import notesCalendarRoutes from '@/modules/notes-calendar/routes';
import widgetsRoutes from '@/modules/widgets/routes';
import formElementsRoutes from '@/modules/form-elements/routes';
import formLayoutsRoutes from '@/modules/form-layouts/routes';
import tablesRoutes from '@/modules/tables/routes';
import reactTablesRoutes from '@/modules/react-tables/routes';
import muiChartsRoutes from '@/modules/mui-charts/routes';
import muiTreesRoutes from '@/modules/mui-trees/routes';
import uiComponentsARoutes from '@/modules/ui-components-a/routes';
import uiComponentsBRoutes from '@/modules/ui-components-b/routes';
import apexChartsRoutes from '@/modules/apex-charts/routes';
import authRoutes from '@/modules/auth/routes';
import frontendPagesRoutes from '@/modules/frontend-pages/routes';
import extrasRoutes from '@/modules/extras/routes';
import materialmRoutes from '@/modules/materialm/routes';

export const moduleRoutes: AppRoute[] = [
  ...dashboardsRoutes,
  ...invoiceRoutes,
  ...accountPricingFaqRoutes,
  ...userProfileRoutes,
  ...userProfileV2Routes,
  ...notesCalendarRoutes,
  ...widgetsRoutes,
  ...formElementsRoutes,
  ...formLayoutsRoutes,
  ...tablesRoutes,
  ...reactTablesRoutes,
  ...muiChartsRoutes,
  ...muiTreesRoutes,
  ...uiComponentsARoutes,
  ...uiComponentsBRoutes,
  ...apexChartsRoutes,
  ...authRoutes,
  ...frontendPagesRoutes,
  ...extrasRoutes,
  ...materialmRoutes,
];
