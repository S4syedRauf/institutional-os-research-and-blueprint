/**
 * Route model shared by all modules.
 * See src/modules/<id>/routes.tsx for usage.
 */
import type { ReactNode } from 'react';

export type RouteLayout = 'full' | 'blank' | 'none';

export interface AppRoute {
  /** URL path, e.g. '/apps/invoice/list'. Must match the reference address bar. */
  path: string;
  /** Page title (document title + breadcrumb). */
  title: string;
  /** Chrome around the page — see routes.tsx header comment. */
  layout: RouteLayout;
  /** The page element, usually `lazyPage(() => import('./pages/X'))`. */
  element: ReactNode;
  /** Reference screenshot numbers this page replicates. */
  screenshots: string[];
}
