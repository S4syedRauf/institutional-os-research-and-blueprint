/**
 * ============================================================================
 *  SIDEBAR  —  floating card on desktop, temporary drawer on mobile
 * ============================================================================
 *  [measured] 002 / 009 (mini):
 *    • desktop card: fixed, 20px from the top/left/bottom edges, 270px wide
 *      (87px in "Collapse" mode), white background, card shadow or border,
 *      radius = customizer border radius
 *    • logo row 70px tall, logo inset 19px/20px
 *    • nav list scrolls (thin overlay scrollbar), profile card pinned bottom
 *  Mini mode: hovering expands the card to 270px OVER the content (no
 *  re-flow), exactly like the reference.
 *  Mobile (< 1200px): MUI temporary Drawer opened by the header hamburger.
 * ----------------------------------------------------------------------------
 */
import { Box, Drawer, useMediaQuery } from '@mui/material';
import type { Theme } from '@mui/material/styles';
import { LAYOUT } from '@/config/theme.config';
import { useCustomizer } from '@/context/CustomizerContext';
import Scrollbar from '@/components/shared/Scrollbar';
import Logo from '../../shared/logo/Logo';
import SidebarItems from './SidebarItems';
import SidebarProfile from './SidebarProfile';

const SidebarContent = ({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) => (
  <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
    {/* Logo row */}
    <Box
      sx={{
        height: LAYOUT.headerHeight,
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        px: collapsed ? 0 : '19px',
        justifyContent: collapsed ? 'center' : 'flex-start',
        pb: '4px', // [measured] logo centre sits 2px above the row centre
      }}
    >
      <Logo collapsed={collapsed} />
    </Box>
    {/* Menu */}
    <Box sx={{ flexGrow: 1, minHeight: 0 }}>
      <Scrollbar sx={{ height: '100%' }}>
        <SidebarItems collapsed={collapsed} onNavigate={onNavigate} />
      </Scrollbar>
    </Box>
    {/* Profile card */}
    {!collapsed && <SidebarProfile />}
  </Box>
);

const Sidebar = () => {
  const { state, set } = useCustomizer();
  const lgUp = useMediaQuery((t: Theme) => t.breakpoints.up('lg'));
  const isMini = state.sidebarType === 'mini';
  const expanded = !isMini || state.isSidebarHover;
  const width = expanded ? LAYOUT.sidebarWidth : LAYOUT.miniSidebarWidth;

  if (!lgUp) {
    return (
      <Drawer
        anchor={state.direction === 'rtl' ? 'right' : 'left'}
        open={state.isMobileSidebarOpen}
        onClose={() => set('isMobileSidebarOpen', false)}
        slotProps={{ paper: { sx: { width: LAYOUT.sidebarWidth, bgcolor: 'background.paper', border: 0 } } }}
      >
        <SidebarContent collapsed={false} onNavigate={() => set('isMobileSidebarOpen', false)} />
      </Drawer>
    );
  }

  return (
    <Box
      component="aside"
      aria-label="Main navigation"
      onMouseEnter={() => isMini && set('isSidebarHover', true)}
      onMouseLeave={() => isMini && set('isSidebarHover', false)}
      sx={(t) => ({
        position: 'fixed',
        top: LAYOUT.outerGap,
        bottom: LAYOUT.outerGap,
        left: LAYOUT.outerGap,
        width,
        zIndex: t.zIndex.drawer,
        bgcolor: 'background.paper',
        borderRadius: `${t.tokens.radius}px`,
        boxShadow: t.tokens.cardStyle === 'shadow' ? t.tokens.shadows.card : 'none',
        border: t.tokens.cardStyle === 'border' ? `1px solid ${t.palette.divider}` : '0 solid transparent',
        overflow: 'hidden',
        transition: 'width .25s ease, box-shadow .25s ease',
      })}
    >
      <SidebarContent collapsed={!expanded} />
    </Box>
  );
};

export default Sidebar;
