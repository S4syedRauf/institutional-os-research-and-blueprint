/**
 * /auth/callback — the redirect URI. Exchanges the code (PKCE) for tokens, then returns to the
 * page the user originally asked for. The exchange runs once per URL even under React StrictMode.
 */
import { useEffect, useState } from 'react';
import { Alert, Box, Button, CircularProgress, Stack, Typography } from '@mui/material';
import { useNavigate } from 'react-router';
import { useAuth } from './AuthContext';

const inFlight = new Map<string, Promise<string>>();

const AuthCallbackPage = () => {
  const { completeSignIn } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const key = window.location.href;
    const run = inFlight.get(key) ?? completeSignIn(key);
    inFlight.set(key, run);
    let alive = true;
    run.then(
      (returnTo) => { if (alive) navigate(returnTo, { replace: true }); },
      (e: unknown) => { inFlight.delete(key); if (alive) setError(e instanceof Error ? e.message : 'Sign-in failed'); },
    );
    return () => { alive = false; };
  }, [completeSignIn, navigate]);
  if (error) {
    return (
      <Box sx={{ p: 4, maxWidth: 560, mx: 'auto' }}>
        <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => navigate('/auth/sign-in', { replace: true })}>Try again</Button>}>
          {error}
        </Alert>
      </Box>
    );
  }
  return (
    <Stack alignItems="center" spacing={2} sx={{ p: 6 }} role="status">
      <CircularProgress size={28} />
      <Typography variant="body2" color="text.secondary">Signing you in…</Typography>
    </Stack>
  );
};
export default AuthCallbackPage;
