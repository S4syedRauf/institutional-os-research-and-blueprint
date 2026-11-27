/**
 * RequireAuth — the route guard. Wrap every authenticated route (src/routes/Router.tsx).
 * Unauthenticated → the browser is sent to the IdP and brought back to the page it asked for.
 * Demo mode (no API configured) has nothing to protect and renders the children.
 */
import { useEffect, type ReactNode } from 'react';
import { Alert, Box, Button, CircularProgress, Stack, Typography } from '@mui/material';
import { useLocation } from 'react-router';
import { useAuth } from './AuthContext';

export const RequireAuth = ({ children }: { children: ReactNode }) => {
  const auth = useAuth();
  const { pathname, search } = useLocation();
  const needsLogin = auth.status === 'unauthenticated';
  const { signIn } = auth;
  useEffect(() => {
    if (needsLogin) signIn(`${pathname}${search}`).catch(() => undefined);
  }, [needsLogin, signIn, pathname, search]);

  if (auth.status === 'demo' || auth.status === 'authenticated') return <>{children}</>;
  if (auth.status === 'error') {
    return (
      <Box sx={{ p: 4, maxWidth: 560, mx: 'auto' }}>
        <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => window.location.reload()}>Retry</Button>}>
          Sign-in could not start: {auth.error?.message ?? 'unknown error'}
        </Alert>
      </Box>
    );
  }
  return (
    <Stack alignItems="center" spacing={2} sx={{ p: 6 }} role="status">
      <CircularProgress size={28} />
      <Typography variant="body2" color="text.secondary">Redirecting to sign-in…</Typography>
    </Stack>
  );
};
