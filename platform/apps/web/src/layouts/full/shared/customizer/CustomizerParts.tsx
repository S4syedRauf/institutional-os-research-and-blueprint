/**
 * Customizer building blocks.
 * [measured] 145/146:
 *  • Section      — 16px/600 title; [measured] 145: title cap → card top 33px,
 *                   card bottom → next title cap 46px (colour grids: 21px / 37px)
 *  • OptionCard   — 62px tall white card, soft shadow, ~20px side padding,
 *                   20px icon + 14px label; ACTIVE = icon in primary colour
 *  • ColorSwatch  — 78×65 card, 25px colour dot, white check on the active one;
 *                   3 per row with 18px gaps
 */
import type { ReactNode } from 'react';
import { Box, ButtonBase, Stack, Tooltip, Typography } from '@mui/material';
import type { Theme } from '@mui/material/styles';
import { IconCheck, SolarIcon } from '@/icons';

export const Section = ({ title, children, hint }: { title: string; children: ReactNode; hint?: ReactNode }) => (
  <Box component="section" sx={{ px: '24px', pt: '24px', pb: '17px' }}>
    <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: '17px' }}>
      <Typography component="h3" sx={{ fontSize: '1rem', fontWeight: 600 }}>
        {title}
      </Typography>
      {hint}
    </Stack>
    {children}
  </Box>
);

/** Row/grid wrapper with the measured 18px gap. */
export const OptionRow = ({ children, columns }: { children: ReactNode; columns?: number }) => (
  <Box
    sx={{
      display: columns ? 'grid' : 'flex',
      gridTemplateColumns: columns ? `repeat(${columns}, 1fr)` : undefined,
      flexWrap: 'wrap',
      gap: '18px',
      // [measured] colour grids sit tighter to their title than option rows
      ...(columns ? { mt: '-12px', mb: '-9px' } : {}),
    }}
  >
    {children}
  </Box>
);

const cardSx = {
  height: 62,
  px: '20px',
  gap: '10px',
  bgcolor: 'background.paper',
  borderRadius: (t: Theme) => `${Math.min(t.tokens.radius, 16)}px`,
  boxShadow: (t: Theme) => t.tokens.shadows.customizerOption,
  color: 'text.primary',
  transition: 'transform .2s ease, box-shadow .2s ease, color .2s ease',
  '&:hover': { transform: 'translateY(-2px)' },
  '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
} as const;

export interface OptionCardProps {
  label: string;
  icon: `solar:${string}`;
  active: boolean;
  onClick: () => void;
}
export const OptionCard = ({ label, icon, active, onClick }: OptionCardProps) => (
  <ButtonBase onClick={onClick} aria-pressed={active} sx={cardSx}>
    <Box sx={{ display: 'flex', color: active ? 'primary.main' : 'text.primary', transition: 'color .2s ease' }}>
      <SolarIcon icon={icon} size={21} />
    </Box>
    <Typography sx={{ fontSize: '0.875rem', color: 'text.primary', whiteSpace: 'nowrap' }}>{label}</Typography>
  </ButtonBase>
);

export interface ColorSwatchProps {
  color: string;
  label: string;
  active: boolean;
  onClick: () => void;
}
export const ColorSwatch = ({ color, label, active, onClick }: ColorSwatchProps) => (
  <Tooltip title={label} placement="top">
    <ButtonBase
      onClick={onClick}
      aria-label={`${label} theme colour`}
      aria-pressed={active}
      sx={{ ...cardSx, px: 0, height: 65, width: '100%', justifyContent: 'center' }}
    >
      <Box
        sx={{
          width: 25,
          height: 25,
          borderRadius: '50%',
          bgcolor: color,
          color: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'transform .2s ease',
          transform: active ? 'scale(1)' : 'scale(0.96)',
        }}
      >
        {active && <IconCheck size={14} stroke={3} />}
      </Box>
    </ButtonBase>
  </Tooltip>
);
