/**
 * ============================================================================
 *  HEADER  —  floating top bar (vertical layout) / logo bar (horizontal)
 * ============================================================================
 *  [measured] 002 (boxed, 1920px): white card 70px tall, 20px below the
 *  viewport top, radius = customizer radius, card shadow; 24px inner padding.
 *    left : hamburger (solar:list-line-duotone 24px)  — toggles full/mini
 *           sidebar on desktop, opens the drawer on mobile
 *    right: Search pill · flag · cart (badge) · moon/sun · bell (dot) · profile
 *           icon buttons 42px with 15px gaps (57px pitch)
 *  The header is sticky: it stays 20px from the top while the page scrolls.
 *  In the horizontal layout the hamburger is replaced by the logo.
 * ----------------------------------------------------------------------------
 */
import { Box, Stack, Tooltip, useMediaQuery } from '@mui/material';
import type { Theme } from '@mui/material/styles';
import { SolarIcon } from '@/icons';
import { LAYOUT } from '@/config/theme.config';
import { useCustomizer } from '@/context/CustomizerContext';
import Logo from '../../shared/logo/Logo';
import { HeaderIconButton } from './HeaderParts';
import Search from './Search';
import Language from './Language';
import Cart from './Cart';
import Notifications from './Notifications';
import Profile from './Profile';

/** Moon (light mode) ⇄ Sun (dark mode). [measured] 002 / 003 */
export const ThemeToggle = () => {
  const { state, toggleMode } = useCustomizer();
  const dark = state.mode === 'dark';
  return (
    <Tooltip title={dark ? 'Light mode' : 'Dark mode'}>
      <HeaderIconButton aria-label="toggle dark mode" onClick={toggleMode}>
        <SolarIcon icon={dark ? 'solar:sun-2-line-duotone' : 'solar:moon-line-duotone'} size={24} />
      </HeaderIconButton>
    </Tooltip>
  );
};

const Header = () => {
  const { state, toggleSidebar, toggleMobileSidebar } = useCustomizer();
  const lgUp = useMediaQuery((t: Theme) => t.breakpoints.up('lg'));
  const smUp = useMediaQuery((t: Theme) => t.breakpoints.up('sm'));
  const horizontal = state.layout === 'horizontal' && lgUp;

  return (
    <Box
      component="header"
      sx={(t) => ({
        position: 'sticky',
        top: LAYOUT.outerGap,
        zIndex: t.zIndex.appBar,
        height: LAYOUT.headerHeight,
        px: '24px',
        display: 'flex',
        alignItems: 'center',
        bgcolor: 'background.paper',
        borderRadius: `${t.tokens.radius}px`,
        boxShadow: t.tokens.cardStyle === 'shadow' ? t.tokens.shadows.card : 'none',
        border: t.tokens.cardStyle === 'border' ? `1px solid ${t.palette.divider}` : '0 solid transparent',
        transition: 'background-color .25s ease, box-shadow .25s ease',
        /* Masks page content scrolling through the 20px gap above the header. */
        '&::before': {
          content: '""',
          position: 'absolute',
          left: -LAYOUT.outerGap,
          right: -LAYOUT.outerGap,
          bottom: '100%',
          height: LAYOUT.outerGap,
          bgcolor: 'background.default',
        },
      })}
    >
      {horizontal ? (
        <Logo />
      ) : (
        <HeaderIconButton aria-label="toggle sidebar" onClick={lgUp ? toggleSidebar : toggleMobileSidebar}>
          <SolarIcon icon="solar:list-line-duotone" size={24} />
        </HeaderIconButton>
      )}
      <Box sx={{ flexGrow: 1 }} />
      <Stack direction="row" alignItems="center" spacing={{ xs: '4px', sm: '15px' }}>
        {smUp && <Search />}
        <Language />
        <Cart />
        <ThemeToggle />
        <Notifications />
        <Profile />
      </Stack>
    </Box>
  );
};

export default Header;
