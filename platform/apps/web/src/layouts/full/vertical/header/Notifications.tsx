/**
 * Notifications — bell with a green status dot + dropdown.
 * [measured] 002/148: 360px wide, 32px side padding, "Notifications" 18px/600
 * with a primary "5 new" chip, rows = 48px avatar + title 14px/600 + subtitle
 * 14px (80px pitch), full-width outlined pill "See all Notifications" (36px).
 */
import { useState } from 'react';
import { Badge, Box, Button, Chip, Popover, Stack, Typography } from '@mui/material';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { SolarIcon } from '@/icons';
import ImageSlot from '@/components/shared/ImageSlot';
import { HeaderIconButton, dropdownProps } from './HeaderParts';
import { NOTIFICATIONS } from './data';

const Notifications = () => {
  const { t } = useTranslation();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  return (
    <>
      <HeaderIconButton aria-label="notifications" aria-expanded={!!anchor} onClick={(e) => setAnchor(e.currentTarget)}>
        <Badge
          variant="dot"
          color="success"
          sx={{ '& .MuiBadge-dot': { width: 6, height: 6, minWidth: 6, top: 1, right: 1, boxShadow: (th) => `0 0 0 2px ${th.palette.background.paper}` } }}
        >
          <SolarIcon icon="solar:bell-bing-line-duotone" size={24} />
        </Badge>
      </HeaderIconButton>
      <Popover open={!!anchor} anchorEl={anchor} onClose={() => setAnchor(null)} {...dropdownProps(360)}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: '32px', pt: '24px', pb: '12px' }}>
          <Typography sx={{ fontSize: '1.125rem', fontWeight: 600 }}>{t('Notifications')}</Typography>
          <Chip label={`${NOTIFICATIONS.length} ${t('new')}`} color="primary" size="small" sx={{ borderRadius: 11, fontWeight: 600 }} />
        </Stack>
        <Box>
          {NOTIFICATIONS.map((n) => (
            <Stack
              key={n.id}
              direction="row"
              alignItems="center"
              spacing="16px"
              sx={{ px: '32px', minHeight: 80, cursor: 'pointer', transition: 'background-color .2s ease', '&:hover': { bgcolor: 'primary.light' } }}
            >
              <ImageSlot id={n.avatarSlot} width={48} height={48} shape="circle" compact />
              <Box sx={{ minWidth: 0 }}>
                <Typography noWrap sx={{ fontSize: '0.875rem', fontWeight: 600, lineHeight: 1.55 }}>
                  {n.title}
                </Typography>
                <Typography noWrap sx={{ fontSize: '0.875rem', color: 'text.primary', lineHeight: 1.55 }}>
                  {n.subtitle}
                </Typography>
              </Box>
            </Stack>
          ))}
        </Box>
        <Box sx={{ px: '24px', pt: '13px', pb: '16px' }}>
          <Button
            fullWidth
            variant="outlined"
            component={Link}
            to="/apps/email"
            onClick={() => setAnchor(null)}
            sx={{ borderRadius: 18, height: 36, fontWeight: 400 }}
          >
            {t('See all Notifications')}
          </Button>
        </Box>
      </Popover>
    </>
  );
};

export default Notifications;
