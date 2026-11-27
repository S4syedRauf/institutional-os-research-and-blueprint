/**
 * Routes — module: ios-auth.
 * ----------------------------------------------------------------------------
 * Sign in. Paths match src/config/navigation.ts; `screenshots` is empty
 * because these are institution-os screens, not replicas of a Spike capture.
 * Layout: blank (no sidebar/header, like Spike auth pages).
 * Customise: add a route here only when its page exists in pages/.
 */
import type { AppRoute } from '@/routes/types';
import { lazyPage } from '@/routes/lazyPage';
const routes: AppRoute[] = [
  { path: '/auth/callback', title: 'Signing in', layout: 'blank', screenshots: [], element: lazyPage(() => import('@/auth/AuthCallbackPage')) },
  { path: '/auth/sign-in', title: 'Sign In', layout: 'blank', screenshots: [], element: lazyPage(() => import('./pages/SignInPage')) },
];
export default routes;
