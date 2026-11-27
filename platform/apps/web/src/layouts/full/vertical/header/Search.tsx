/**
 * Search — "Try to searching" pill that opens the Quick Page Links popover.
 * [measured] 002/151:
 *   • pill 178×42, 1px divider border, fully rounded, 20px magnifier + 14px text
 *   • popover 528px wide: search input 438×44 + close (X) · divider ·
 *     "Quick Page Links" 18px/600 · items (title 14px + path 12px, 53px pitch)
 *     in a ~585px scroll area
 * The list is generated from MenuItems.ts, so new pages appear automatically.
 */
import { useMemo, useState, type MouseEvent } from 'react';
import { Box, ButtonBase, Divider, IconButton, InputBase, Popover, Typography } from '@mui/material';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { IconX, SolarIcon } from '@/icons';
import Scrollbar from '@/components/shared/Scrollbar';
import { flattenMenu } from '../sidebar/MenuItems';

const Search = () => {
  const { t } = useTranslation();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [query, setQuery] = useState('');
  const links = useMemo(() => flattenMenu().filter((i) => !i.external && !i.disabled), []);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? links.filter((l) => l.title.toLowerCase().includes(q) || l.href?.toLowerCase().includes(q)) : links;
  }, [links, query]);

  const close = () => {
    setAnchor(null);
    setQuery('');
  };

  return (
    <>
      <ButtonBase
        onClick={(e: MouseEvent<HTMLElement>) => setAnchor(e.currentTarget)}
        aria-haspopup="dialog"
        aria-expanded={!!anchor}
        sx={{
          height: 42,
          minWidth: 178,
          px: '15px',
          gap: '8px',
          justifyContent: 'flex-start',
          borderRadius: 21,
          border: (th) => `1px solid ${th.palette.divider}`,
          color: 'text.primary',
          fontSize: '0.875rem',
          transition: 'border-color .2s ease, color .2s ease',
          '&:hover': { borderColor: 'primary.main', color: 'primary.main' },
        }}
      >
        <SolarIcon icon="solar:magnifier-linear" size={20} />
        <Box component="span" sx={{ color: 'text.primary', whiteSpace: 'nowrap' }}>
          {t('Try to searching')}
        </Box>
      </ButtonBase>

      <Popover
        open={!!anchor}
        anchorEl={anchor}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        disableScrollLock
        slotProps={{
          paper: {
            sx: (th) => ({
              width: 528,
              maxWidth: 'calc(100vw - 32px)',
              border: `1px solid ${th.palette.divider}`,
              boxShadow: th.tokens.shadows.dropdown,
              borderRadius: `${Math.min(th.tokens.radius, 12)}px`,
            }),
          },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '16px', p: '24px', pt: '32px' }}>
          <InputBase
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('Search here')}
            inputProps={{ 'aria-label': 'Search pages' }}
            sx={(th) => ({
              flexGrow: 1,
              height: 44,
              px: '14px',
              fontSize: '0.875rem',
              border: `1px solid ${th.palette.divider}`,
              borderRadius: `${Math.max(4, Math.round(th.tokens.radius * 0.5))}px`,
              '&.Mui-focused': { borderColor: th.palette.primary.main },
            })}
          />
          <IconButton onClick={close} aria-label="close search" sx={{ color: 'text.secondary' }}>
            <IconX size={18} />
          </IconButton>
        </Box>
        <Divider />
        <Box sx={{ p: '24px', pr: '8px', pb: 0 }}>
          <Typography sx={{ fontSize: '1.125rem', fontWeight: 600, mb: '12px' }}>{t('Quick Page Links')}</Typography>
        </Box>
        <Scrollbar sx={{ maxHeight: 520, px: '24px', pb: '16px' }}>
          {filtered.map((l) => (
            <Box
              key={l.id}
              component={Link}
              to={l.href ?? '#'}
              onClick={close}
              sx={{
                display: 'block',
                py: '7px',
                minHeight: 53,
                color: 'text.primary',
                transition: 'color .2s ease',
                '&:hover': { color: 'primary.main' },
              }}
            >
              <Typography sx={{ fontSize: '0.875rem', color: 'inherit', lineHeight: 1.45 }}>{t(l.title)}</Typography>
              <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary', lineHeight: 1.45 }}>{l.href}</Typography>
            </Box>
          ))}
          {filtered.length === 0 && (
            <Typography sx={{ fontSize: '0.875rem', color: 'text.secondary', py: 2 }}>No pages match “{query}”.</Typography>
          )}
        </Scrollbar>
      </Popover>
    </>
  );
};

export default Search;
