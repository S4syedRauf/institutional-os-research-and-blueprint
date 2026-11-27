/**
 * Profile — avatar + name button and the "User Profile" dropdown.
 * [measured] 002/147:
 *   • trigger: 45px avatar on a pale tint, "Mike Nielsen" 16px/600, "Admin" 14px
 *   • dropdown 360px, 32px padding, "User Profile" 18px/600, 95px avatar,
 *     name 16px/600, role 14px, mail icon + e-mail, divider, 3 links with a
 *     45px tinted icon box (radius 8, 77px pitch), contained pill "Log out"
 */
import { useState } from 'react';
import { Box, Button, ButtonBase, Divider, Popover, Stack, Typography, useMediaQuery } from '@mui/material';
import type { Theme } from '@mui/material/styles';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { SolarIcon } from '@/icons';
import { BRAND } from '@/config/theme.config';
import ImageSlot from '@/components/shared/ImageSlot';
import { dropdownProps } from './HeaderParts';
import { PROFILE_LINKS } from './data';
import { useAuth } from '@/auth/AuthContext';

const Profile = () => {
  const { t } = useTranslation();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const mdUp = useMediaQuery((th: Theme) => th.breakpoints.up('md'));
  const close = () => setAnchor(null);
  const auth = useAuth();

  return (
    <>
      <ButtonBase
        aria-label="user profile"
        aria-expanded={!!anchor}
        onClick={(e) => setAnchor(e.currentTarget)}
        sx={{ gap: '16px', px: { xs: 0, md: '16px' }, py: '6px', borderRadius: 30, textAlign: 'left' }}
      >
        <Box sx={{ width: 45, height: 45, borderRadius: '50%', bgcolor: 'primary.light', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          <ImageSlot id={BRAND.user.avatarSlot} width={45} height={45} shape="circle" compact />
        </Box>
        {mdUp && (
          <Box>
            <Typography sx={{ fontSize: '1rem', fontWeight: 600, lineHeight: 1.3, color: 'text.primary' }}>{BRAND.user.fullName}</Typography>
            <Typography sx={{ fontSize: '0.875rem', lineHeight: 1.4, color: 'text.primary' }}>{BRAND.user.role}</Typography>
          </Box>
        )}
      </ButtonBase>

      <Popover
        open={!!anchor}
        anchorEl={anchor}
        onClose={close}
        {...dropdownProps(360)}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
      >
        {/* [measured] 147: 360×527 — heading cap 43px below the top, 36px side padding */}
        <Box sx={{ px: '32px', pt: '42px', pb: '40px' }}>
          <Typography sx={{ fontSize: '1.125rem', fontWeight: 600, mb: '26px' }}>{t('User Profile')}</Typography>
          <Stack direction="row" alignItems="center" spacing="16px" sx={{ pb: '24px' }}>
            <Box sx={{ width: 95, height: 95, borderRadius: '50%', bgcolor: 'primary.light', overflow: 'hidden', flexShrink: 0 }}>
              <ImageSlot id={BRAND.user.avatarSlot} width={95} height={95} shape="circle" compact />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontSize: '1rem', fontWeight: 600 }}>{BRAND.user.fullName}</Typography>
              <Typography sx={{ fontSize: '0.875rem' }}>{BRAND.user.role}</Typography>
              <Stack direction="row" alignItems="center" spacing="8px" sx={{ mt: '4px' }}>
                <SolarIcon icon="solar:letter-line-duotone" size={15} />
                <Typography noWrap sx={{ fontSize: '0.875rem' }}>{BRAND.user.email}</Typography>
              </Stack>
            </Box>
          </Stack>
          <Divider />
          {/* Links start right under the divider; each row is 77px (45px icon box centred). */}
          <Box>
            {PROFILE_LINKS.map((l) => (
              <Stack
                key={l.id}
                component={Link}
                to={l.href}
                onClick={close}
                direction="row"
                alignItems="center"
                spacing="16px"
                sx={{
                  minHeight: 77,
                  color: 'text.primary',
                  '&:hover .profile-link-title': { color: 'primary.main' },
                }}
              >
                <Box
                  sx={{
                    width: 45,
                    height: 45,
                    flexShrink: 0,
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    bgcolor: `${l.color}.light`,
                    color: `${l.color}.main`,
                  }}
                >
                  <SolarIcon icon={l.icon} size={24} />
                </Box>
                <Box>
                  <Typography className="profile-link-title" sx={{ fontSize: '0.875rem', fontWeight: 600, transition: 'color .2s ease' }}>
                    {t(l.title)}
                  </Typography>
                  <Typography sx={{ fontSize: '0.875rem' }}>{t(l.subtitle)}</Typography>
                </Box>
              </Stack>
            ))}
          </Box>
          {auth.status === 'demo' ? (
            <Button
              fullWidth
              variant="contained"
              component={Link}
              to="/auth/sign-in"
              onClick={close}
              sx={{ mt: '16px', borderRadius: 18, height: 36, fontWeight: 400 }}
            >
              {t('Log out')}
            </Button>
          ) : (
            /* institution-os (T-1.1): ends the IdP session, not just a page change. */
            <Button
              fullWidth
              variant="contained"
              onClick={() => { close(); void auth.signOut(); }}
              sx={{ mt: '16px', borderRadius: 18, height: 36, fontWeight: 400 }}
            >
              {t('Log out')}
            </Button>
          )}
        </Box>
      </Popover>
    </>
  );
};

export default Profile;
