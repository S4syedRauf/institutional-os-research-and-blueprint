/**
 * Routes — module: ios-org.
 * ----------------------------------------------------------------------------
 * Organisation structure. Paths match src/config/navigation.ts; `screenshots` is empty
 * because these are institution-os screens, not replicas of a Spike capture.
 * Layout: full (Spike sidebar + header shell).
 * Customise: add a route here only when its page exists in pages/.
 */
import type { AppRoute } from '@/routes/types';
import { lazyPage } from '@/routes/lazyPage';
const routes: AppRoute[] = [
  { path: '/org/structure', title: 'Organisation Structure', layout: 'full', screenshots: [], element: lazyPage(() => import('./pages/OrgStructurePage')) },
];
export default routes;
