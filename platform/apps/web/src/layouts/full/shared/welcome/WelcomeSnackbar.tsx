/**
 * WelcomeSnackbar — "Welcome To Spike / Easy to customize the Template!!!"
 * [measured] 003: filled primary alert, top-right (24px insets), ~292px wide,
 * info icon + 14px/500 title + 12px body + close X. Shown once per browser
 * session; auto-hides after 6 s. Text lives in BRAND / below.
 */
import { useEffect, useState } from 'react';
import { Alert, Snackbar, Typography } from '@mui/material';
import { BRAND } from '@/config/theme.config';

const SESSION_KEY = 'institution-os:welcome-shown';

const WelcomeSnackbar = () => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem(SESSION_KEY)) return;
    const id = window.setTimeout(() => {
      setOpen(true);
      sessionStorage.setItem(SESSION_KEY, '1');
    }, 600);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <Snackbar
      open={open}
      autoHideDuration={6000}
      onClose={(_, reason) => reason !== 'clickaway' && setOpen(false)}
      anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
    >
      <Alert
        variant="filled"
        severity="info"
        onClose={() => setOpen(false)}
        sx={{ minWidth: 292, borderRadius: '12px', bgcolor: 'primary.main', color: 'primary.contrastText', alignItems: 'flex-start', boxShadow: (t) => t.tokens.shadows.dropdown }}
      >
        <Typography sx={{ fontSize: '0.875rem', fontWeight: 500, color: 'inherit' }}>Welcome To {BRAND.shortName}</Typography>
        <Typography sx={{ fontSize: '0.75rem', color: 'inherit' }}>Demo tenant: data is illustrative until the API is connected.</Typography>
      </Alert>
    </Snackbar>
  );
};

export default WelcomeSnackbar;
