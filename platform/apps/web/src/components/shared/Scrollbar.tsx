/**
 * Scrollbar — thin overlay scrollbar (SimpleBar) used by the sidebar,
 * dropdown lists and chat panes. Falls back to native scrolling on touch
 * devices where overlay scrollbars feel unnatural.
 */
import type { ReactNode } from 'react';
import SimpleBar from 'simplebar-react';
import 'simplebar-react/dist/simplebar.min.css';
import { Box, type SxProps, type Theme } from '@mui/material';
import { styled } from '@mui/material/styles';

const StyledSimpleBar = styled(SimpleBar)(({ theme }) => ({
  maxHeight: '100%',
  '.simplebar-scrollbar:before': { backgroundColor: theme.palette.grey[400] },
  '.simplebar-scrollbar.simplebar-visible:before': { opacity: 0.6 },
}));

const isTouch = typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

const Scrollbar = ({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) =>
  isTouch ? <Box sx={{ overflowX: 'auto', ...sx }}>{children}</Box> : <StyledSimpleBar sx={sx}>{children}</StyledSimpleBar>;

export default Scrollbar;
