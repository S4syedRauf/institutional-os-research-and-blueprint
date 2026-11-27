/**
 * NotFound — generic 404 for unknown URLs. (The designed "Error" page from
 * the reference lives in src/modules/auth and is routed at /auth/error.)
 */
import { Button, Stack, Typography } from '@mui/material';
import { Link } from 'react-router';

const NotFound = () => (
  <Stack alignItems="center" justifyContent="center" spacing={2} sx={{ minHeight: '100vh', textAlign: 'center', px: 2 }}>
    <Typography sx={{ fontSize: '4.5rem', fontWeight: 700, color: 'primary.main', lineHeight: 1 }}>404</Typography>
    <Typography variant="h4">Page not found</Typography>
    <Typography color="text.secondary">The page you are looking for does not exist in this UI system.</Typography>
    <Button component={Link} to="/" variant="contained" sx={{ borderRadius: 20 }}>
      Go Back to Home
    </Button>
  </Stack>
);

export default NotFound;
