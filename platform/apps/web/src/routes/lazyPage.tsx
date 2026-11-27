/**
 * lazyPage — code-splits a page and shows a slim themed loader meanwhile.
 *
 *   element: lazyPage(() => import('./pages/InvoiceList'))
 *
 * The imported module must `export default` the page component.
 */
import { lazy, Suspense, type ComponentType } from 'react';
import { Box, LinearProgress } from '@mui/material';

export const PageLoader = () => (
  <Box sx={{ width: '100%', py: 6, px: 2 }}>
    <LinearProgress sx={{ maxWidth: 240, mx: 'auto' }} />
  </Box>
);

export const lazyPage = (factory: () => Promise<{ default: ComponentType }>) => {
  const Page = lazy(factory);
  return (
    <Suspense fallback={<PageLoader />}>
      <Page />
    </Suspense>
  );
};
