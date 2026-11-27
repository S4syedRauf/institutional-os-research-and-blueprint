/**
 * ============================================================================
 *  FULL LAYOUT  —  admin shell: sidebar + header + page + customizer
 * ============================================================================
 *  [measured] 002 (full sidebar) / 009 (mini) at 1920px:
 *    • main column starts at the sidebar card's right edge
 *        full : 20 + 270 = 290px      mini : 20 + 87 = 107px
 *      and ends 20px before the viewport's right edge
 *    • Boxed  → MUI Container maxWidth "lg" (1200px) + 24px padding, centred
 *      Full   → full width + 24px padding
 *    • header 20px from the top; page content 24px below the header
 *  Horizontal layout: no sidebar; header shows the logo; HorizontalNav below.
 *  Mobile (<1200px): sidebar becomes a drawer, main column is full width.
 * ----------------------------------------------------------------------------
 */
import { Box, Container, useMediaQuery } from '@mui/material';
import type { Theme } from '@mui/material/styles';
import { Outlet } from 'react-router';
import { LAYOUT } from '@/config/theme.config';
import { useCustomizer } from '@/context/CustomizerContext';
import Sidebar from './vertical/sidebar/Sidebar';
import Header from './vertical/header/Header';
import HorizontalNav from './horizontal/HorizontalNav';
import Customizer from './shared/customizer/Customizer';
import WelcomeSnackbar from './shared/welcome/WelcomeSnackbar';

const FullLayout = () => {
  const { state } = useCustomizer();
  const lgUp = useMediaQuery((t: Theme) => t.breakpoints.up('lg'));
  const horizontal = state.layout === 'horizontal' && lgUp;
  /* The mini sidebar keeps the 87px offset even while hover-expanded (overlay). */
  const sidebarWidth = state.sidebarType === 'mini' ? LAYOUT.miniSidebarWidth : LAYOUT.sidebarWidth;
  const offset = lgUp && !horizontal ? LAYOUT.outerGap + sidebarWidth : 0;

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', width: '100%', bgcolor: 'background.default' }}>
      {!horizontal && <Sidebar />}

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minWidth: 0,
          ml: `${offset}px`,
          mr: lgUp ? `${LAYOUT.outerGap}px` : 0,
          pt: `${LAYOUT.outerGap}px`,
          transition: 'margin .25s ease',
        }}
      >
        <Container
          maxWidth={state.isBoxed ? 'lg' : false}
          disableGutters
          sx={{ px: `${LAYOUT.containerPadding}px`, transition: 'max-width .25s ease' }}
        >
          <Header />
          {horizontal && <HorizontalNav />}
          <Box sx={{ pt: '24px', pb: '30px', minHeight: `calc(100vh - ${LAYOUT.headerHeight + LAYOUT.outerGap}px)` }}>
            <Outlet />
          </Box>
        </Container>
      </Box>

      <Customizer />
      <WelcomeSnackbar />
    </Box>
  );
};

export default FullLayout;
