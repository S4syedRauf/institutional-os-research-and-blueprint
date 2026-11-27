/**
 * SidebarProfile — the tinted user card pinned to the bottom of the sidebar.
 * [measured] 002: inset 24px left/right/bottom, 80px tall, primary.light
 * background, 40px avatar, "Mike" 16px/600, "Admin" 14px, logout icon in
 * primary (solar:logout-line-duotone). Hidden in the mini sidebar.
 */
import { Box, IconButton, Tooltip, Typography } from '@mui/material';
import { Link } from 'react-router';
import { SolarIcon } from '@/icons';
import { BRAND } from '@/config/theme.config';
import ImageSlot from '@/components/shared/ImageSlot';
import { useAuth } from '@/auth/AuthContext';

const SidebarProfile = () => {
  const auth = useAuth();
  return (
  <Box
    sx={{
      mx: '24px',
      mb: '24px',
      height: 82, // [measured] 002: y 801–882
      px: '22px',
      flexShrink: 0,
      display: 'flex',
      alignItems: 'center',
      gap: '16px',
      borderRadius: (t) => `${Math.min(t.tokens.radius, 18)}px`,
      bgcolor: 'primary.light',
    }}
  >
    <ImageSlot id={BRAND.user.avatarSlot} width={40} height={40} shape="circle" compact />
    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
      <Typography noWrap sx={{ fontSize: '1rem', fontWeight: 600, color: 'text.primary', lineHeight: 1.4 }}>
        {BRAND.user.firstName}
      </Typography>
      <Typography noWrap sx={{ fontSize: '0.875rem', color: 'text.primary', lineHeight: 1.4 }}>
        {BRAND.user.role}
      </Typography>
    </Box>
    <Tooltip title="Logout" placement="top">
      {auth.status === 'demo' ? (
        <IconButton component={Link} to="/auth/sign-in" aria-label="logout" sx={{ color: 'primary.main' }}>
          <SolarIcon icon="solar:logout-line-duotone" size={22} />
        </IconButton>
      ) : (
        <IconButton onClick={() => void auth.signOut()} aria-label="logout" sx={{ color: 'primary.main' }}>
          <SolarIcon icon="solar:logout-line-duotone" size={22} />
        </IconButton>
      )}
    </Tooltip>
  </Box>
  );
};

export default SidebarProfile;
