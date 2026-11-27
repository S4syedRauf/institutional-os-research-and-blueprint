/**
 * BlankLayout — no sidebar/header. Used by auth, error and maintenance pages
 * (route layout: 'blank'). The customizer FAB stays available so you can
 * preview those pages in dark mode, RTL and every colour preset.
 */
import { Box } from '@mui/material';
import { Outlet } from 'react-router';
import Customizer from '../full/shared/customizer/Customizer';

const BlankLayout = () => (
  <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
    <Outlet />
    <Customizer />
  </Box>
);

export default BlankLayout;
