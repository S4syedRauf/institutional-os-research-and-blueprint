/**
 * ============================================================================
 *  ROUTER
 * ============================================================================
 *  Routes are declared by each module (src/modules/<id>/routes.tsx) and
 *  aggregated in ./moduleRoutes.ts. This file only places them in a layout:
 *    layout 'full'  → <FullLayout>  (sidebar + header + customizer)
 *    layout 'blank' → <BlankLayout> (auth, error, maintenance)
 *    layout 'none'  → top level     (frontend pages with their own chrome)
 *  Sidebar links without a module route get the <NotCaptured> placeholder so
 *  every menu entry is navigable. Unknown URLs render <NotFound>.
 * ----------------------------------------------------------------------------
 */
import { useEffect, type ReactNode } from 'react';
import { createBrowserRouter, matchPath, type RouteObject } from 'react-router';
import FullLayout from '@/layouts/full/FullLayout';
import BlankLayout from '@/layouts/blank/BlankLayout';
import { flattenMenu } from '@/layouts/full/vertical/sidebar/MenuItems';
import { BRAND } from '@/config/theme.config';
import { RequireAuth } from '@/auth/RequireAuth';
import { lazyPage } from './lazyPage';
import { moduleRoutes } from './moduleRoutes';
import type { AppRoute } from './types';

/** Sets document.title from the route title (pages may refine it). */
const RouteMeta = ({ title, children }: { title: string; children: ReactNode }) => {
  useEffect(() => {
    document.title = `${title} | ${BRAND.name}`;
  }, [title]);
  return <>{children}</>;
};

const toObject = (r: AppRoute): RouteObject => ({
  path: r.path,
  element: <RouteMeta title={r.title}>{r.element}</RouteMeta>,
});

const byLayout = (layout: AppRoute['layout']) => moduleRoutes.filter((r) => r.layout === layout).map(toObject);

/** Menu hrefs that no module registered → placeholder page. */
const placeholderRoutes: RouteObject[] = flattenMenu()
  .filter((i) => i.href && !i.external && !moduleRoutes.some((r) => matchPath(r.path, i.href!)))
  .map((i) => ({
    path: i.href!,
    element: <RouteMeta title={i.title}>{lazyPage(() => import('@/pages/NotCaptured'))}</RouteMeta>,
  }));

export const router = createBrowserRouter([
  /* T-1.1: every route in the full layout (the whole console) requires a signed-in user. */
  { element: <RequireAuth><FullLayout /></RequireAuth>, children: [...byLayout('full'), ...placeholderRoutes] },
  { element: <BlankLayout />, children: [...byLayout('blank'), { path: '*', element: lazyPage(() => import('@/pages/NotFound')) }] },
  ...byLayout('none'),
]);
