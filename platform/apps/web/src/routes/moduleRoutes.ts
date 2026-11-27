/**
 * Module route registry (auto-generated list — one import per module).
 * To add a new module: create src/modules/<id>/routes.tsx and add it here.
 */
import type { AppRoute } from './types';
/* institution-os modules (Spike demo modules are not shipped; see SPIKE-PROVENANCE.md). */
import iosOverviewRoutes from '@/modules/ios-overview/routes';
import iosOrgRoutes from '@/modules/ios-org/routes';
import iosPeopleRoutes from '@/modules/ios-people/routes';
import iosAccessRoutes from '@/modules/ios-access/routes';
import iosAuditRoutes from '@/modules/ios-audit/routes';
import iosAuthRoutes from '@/modules/ios-auth/routes';

export const moduleRoutes: AppRoute[] = [
  ...iosOverviewRoutes,
  ...iosOrgRoutes,
  ...iosPeopleRoutes,
  ...iosAccessRoutes,
  ...iosAuditRoutes,
  ...iosAuthRoutes,

];
