/**
 * SignInPage — institution-os sign-in (blank layout).
 * ----------------------------------------------------------------------------
 * Spike source: src/modules/auth/pages/AuthPages.tsx LoginPage (auth1
 * composition: two equal columns; brand + illustration on the start side,
 * 1.875rem heading + muted subtitle + form on the end side) and
 * auth/components/LoginForm.tsx (44px fields and buttons, outlined provider
 * buttons, "or …" Divider, 0.875rem/600 field labels, CustomTextField).
 * Adaptation: no username/password. Institution OS never stores passwords;
 * the user finds their institution by email (home-realm discovery) and is
 * sent to the OIDC identity provider (authorisation code + PKCE, src/auth,
 * ADR-0010). In demo mode (no VITE_API_URL) there is nothing to sign in to:
 * the page says so and offers the demo console.
 * Customise: copy below; discovery directory in ../data/discovery.ts.
 */
import { useState, type FormEvent } from 'react';
import { Alert, Box, Button, Divider, Link, Stack, Typography } from '@mui/material';
import { Link as RouterLink, Navigate } from 'react-router';
import { CustomTextField } from '@/components/forms/theme-elements';
import { SolarIcon } from '@/icons';
import { BRAND } from '@/config/theme.config';
import AuthShell, { AuthBrand, AuthIllustration } from '../components/AuthShell';
import { discover, type Discovery } from '../data/discovery';
import { useAuth } from '@/auth/AuthContext';

const SignInForm = () => {
  const auth = useAuth();
  const demo = auth.status === 'demo';
  const [email, setEmail] = useState('');
  const [startError, setStartError] = useState<string | null>(null);
  const [found, setFound] = useState<Discovery | null>(null);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const d = discover(email);
    setFound(d);
  };

  /** Sends the browser to the identity provider; the e-mail only pre-fills the IdP's own form (login_hint). */
  const start = (loginHint?: string) => {
    setStartError(null);
    auth.signIn('/', loginHint).catch((e: unknown) => setStartError(e instanceof Error ? e.message : 'Could not reach the identity provider'));
  };

  if (auth.status === 'authenticated') return <Navigate to="/" replace />;

  return (
    <Stack spacing={1.75} component="form" onSubmit={onSubmit} noValidate>
      {demo ? (
        <Alert severity="info">
          Demo mode: no identity provider is configured (VITE_API_URL is unset), so there is nothing to sign in to. The demo console shows fictional data.
        </Alert>
      ) : (
        <Button variant="contained" fullWidth disabled={auth.status === 'loading'} onClick={() => start()} startIcon={<SolarIcon icon="solar:buildings-2-line-duotone" size={20} />} sx={{ minHeight: 44 }}>
          Sign in with your institution
        </Button>
      )}
      {startError && <Alert severity="error">{startError}</Alert>}
      <Divider sx={{ '&:before, &:after': { borderColor: 'divider' }, color: 'text.primary', fontSize: '0.875rem' }}>or find your institution</Divider>
      <Box>
        <Typography component="label" htmlFor="email" sx={{ display: 'block', mb: 0.75, fontSize: '0.875rem', fontWeight: 600 }}>Work or school email</Typography>
        <CustomTextField
          id="email"
          type="email"
          autoComplete="username"
          placeholder="name@school.edu"
          value={email}
          onChange={(e) => { setEmail(e.target.value); setFound(null); }}
          fullWidth
          error={found?.kind === 'invalid'}
          helperText={found?.kind === 'invalid' ? 'Enter a full email address, e.g. name@school.edu' : ' '}
        />
      </Box>
      {found?.kind === 'found' && (
        <Alert severity="success" icon={<SolarIcon icon="solar:shield-check-line-duotone" size={22} />} action={demo ? undefined : <Button color="inherit" size="small" onClick={() => start(email.trim())}>Continue</Button>}>
          <strong>{found.result.tenantName}</strong> signs in with {found.result.providerLabel}.
          <Box component="span" sx={{ display: 'block', fontSize: '0.75rem', opacity: 0.8, wordBreak: 'break-all' }}>{found.result.issuer}</Box>
        </Alert>
      )}
      {found?.kind === 'unknown' && (
        <Alert severity="warning">
          No institution uses <strong>{found.domain}</strong> yet. Check the address, or ask your institution&apos;s IT team to connect their identity provider.
        </Alert>
      )}
      <Button type="submit" variant={demo ? 'contained' : 'outlined'} fullWidth sx={{ minHeight: 44 }}>Find my institution</Button>
      <Stack direction="row" spacing={1} alignItems="flex-start" sx={{ pt: 0.5, color: 'text.secondary' }}>
        <SolarIcon icon="solar:lock-keyhole-minimalistic-line-duotone" size={18} />
        <Typography sx={{ fontSize: '0.8125rem' }}>
          {BRAND.name} never stores your password. Your institution&apos;s identity provider signs you in (OpenID Connect).
        </Typography>
      </Stack>
      <Typography align="center" sx={{ fontSize: '0.875rem', pt: 0.5 }}>
        Just exploring?{' '}
        <Link component={RouterLink} to="/" underline="none">Open the demo console</Link>
      </Typography>
    </Stack>
  );
};

const SignInPage = () => (
  <AuthShell variant="login">
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) minmax(0, 1fr)' }, minHeight: { md: 710 } }}>
      <Box sx={{ minWidth: 0, p: { xs: '28px 24px 0', md: '36px 20px 20px 67px' }, display: 'flex', flexDirection: 'column' }}>
        <AuthBrand />
        <Box sx={{ flex: 1, display: { xs: 'none', md: 'flex' }, alignItems: 'center', justifyContent: 'center', mt: 2 }}>
          <AuthIllustration width={450} height={415} />
        </Box>
      </Box>
      <Box sx={{ minWidth: 0, p: { xs: '24px', md: '88px 67px 50px 40px' }, display: 'flex', alignItems: 'center' }}>
        <Box sx={{ width: '100%' }}>
          <Typography variant="h4" sx={{ fontSize: '1.875rem', mb: 0.75 }}>Welcome to {BRAND.name}</Typography>
          <Typography sx={{ fontSize: '0.875rem', color: 'text.secondary', mb: 2.75 }}>Sign in with your institution account</Typography>
          <SignInForm />
        </Box>
      </Box>
    </Box>
  </AuthShell>
);

export default SignInPage;
