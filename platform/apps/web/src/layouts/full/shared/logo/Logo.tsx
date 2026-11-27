/**
 * Logo — rocket mark + "Spike Admin" word-mark (sidebar, horizontal header,
 * auth pages). [measured] mark 32px, word-mark 21px / 600, gap 12px; the
 * whole logo row is 70px tall with a 20px inset.
 *
 * Rebrand: change BRAND.name in src/config/theme.config.ts and/or replace
 * src/icons/custom/SpikeLogoMark.tsx (or upload an image and swap the mark
 * for <ImageSlot id="shell.logo" />).
 */
import { Box, Typography } from '@mui/material';
import { Link } from 'react-router';
import { SpikeLogoMark } from '@/icons';
import { BRAND } from '@/config/theme.config';

export interface LogoProps {
  /** Show only the mark (mini sidebar). */
  collapsed?: boolean;
  to?: string;
}

const Logo = ({ collapsed = false, to = '/' }: LogoProps) => (
  <Box
    component={Link}
    to={to}
    aria-label={`${BRAND.name} home`}
    sx={{ display: 'inline-flex', alignItems: 'center', gap: '12px', textDecoration: 'none', color: 'text.primary', height: 32 }}
  >
    <SpikeLogoMark size={32} />
    {!collapsed && (
      <Typography component="span" sx={{ fontSize: '1.3125rem', fontWeight: 600, whiteSpace: 'nowrap', lineHeight: 1 }}>
        {BRAND.name}
      </Typography>
    )}
  </Box>
);

export default Logo;
