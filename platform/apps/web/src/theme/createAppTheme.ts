/**
 * ============================================================================
 *  THEME FACTORY
 * ============================================================================
 *  `createAppTheme(state)` converts the customizer state into a complete MUI
 *  theme. It is re-run whenever a setting changes, so every component that
 *  uses the theme (or `sx`) updates instantly and smoothly.
 *
 *  Structure:
 *    1. palette      ← tokens/palette.ts + tokens/presets.ts
 *    2. typography   ← tokens/typography.ts
 *    3. tokens       ← custom design tokens (radius, card style, shadows …)
 *    4. components   ← global look of MUI components (see section comments)
 * ----------------------------------------------------------------------------
 */
import { alpha, createTheme, type Theme } from '@mui/material/styles';
import type {} from '@mui/x-date-pickers/themeAugmentation';
import type { CustomizerState } from '@/config/theme.config';
import { darkPalette, lightPalette, shadowTokens } from './tokens/palette';
import { getPreset } from './tokens/presets';
import { buildTypography } from './tokens/typography';

export const createAppTheme = (state: CustomizerState): Theme => {
  const isDark = state.mode === 'dark';
  const base = isDark ? darkPalette : lightPalette;
  const preset = getPreset(state.activeTheme, state.customPrimary, state.customSecondary);
  const brand = isDark ? preset.dark : preset.light;
  const shadows = isDark ? shadowTokens.dark : shadowTokens.light;
  const radius = state.borderRadius;
  /** Inputs use a smaller radius than cards so fields never look like pills. */
  const inputRadius = Math.max(4, Math.round(radius * 0.5));

  const theme = createTheme({
    direction: state.direction,
    palette: {
      mode: state.mode,
      primary: brand.primary,
      secondary: brand.secondary,
      success: base.success,
      info: base.info,
      warning: base.warning,
      error: base.error,
      grey: base.grey,
      text: base.text,
      background: base.background,
      divider: base.divider,
      action: {
        hover: base.hover,
        hoverOpacity: 0.02,
        disabledBackground: alpha(isDark ? '#FFFFFF' : '#495258', 0.12),
      },
    },
    shape: { borderRadius: radius },
    typography: buildTypography(state.fontFamily, state.fontScale),
    breakpoints: { values: { xs: 0, sm: 600, md: 900, lg: 1200, xl: 1536 } },
    tokens: {
      radius,
      cardStyle: state.cardStyle,
      layout: state.layout,
      sidebarType: state.sidebarType,
      isBoxed: state.isBoxed,
      shadows,
      hover: base.hover,
      navCaption: base.navCaption,
      cardBorder: base.divider,
    },
  });

  const cardShadow = state.cardStyle === 'shadow' ? shadows.card : 'none';
  const cardBorder = state.cardStyle === 'border' ? `1px solid ${base.divider}` : '0 solid transparent';

  theme.components = {
    /* ── Global CSS ───────────────────────────────────────────────────── */
    MuiCssBaseline: {
      styleOverrides: {
        html: { fontSize: `${state.fontScale * 100}%` },
        body: {
          backgroundColor: base.background.default,
          transition: 'background-color .25s ease, color .25s ease',
        },
        '*::-webkit-scrollbar': { width: 7, height: 7 },
        '*::-webkit-scrollbar-thumb': { backgroundColor: alpha(base.text.secondary, 0.35), borderRadius: 8 },
        '*::-webkit-scrollbar-track': { backgroundColor: 'transparent' },
        a: { color: brand.primary.main, textDecoration: 'none' },
        '.apexcharts-tooltip, .apexcharts-xaxistooltip, .apexcharts-yaxistooltip': {
          fontFamily: 'inherit !important',
        },
        '.apexcharts-text, .apexcharts-legend-text': { fontFamily: 'inherit !important' },
      },
    },

    /* ── Cards: radius + shadow OR border (customizer "Card With") ────── */
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          borderRadius: radius,
          boxShadow: cardShadow,
          border: cardBorder,
          backgroundImage: 'none',
          transition: 'box-shadow .25s ease, border-color .25s ease, background-color .25s ease',
        },
      },
    },
    MuiCardContent: {
      styleOverrides: { root: { padding: 30, '&:last-child': { paddingBottom: 30 } } }, // [measured] 30px
    },
    MuiCardHeader: {
      styleOverrides: {
        root: { padding: '18px 24px' },
        title: { fontSize: '1.125rem', fontWeight: 600 },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: 'none' },
        rounded: { borderRadius: radius },
      },
    },

    /* ── Buttons: no elevation, rounded by global radius ─────────────── */
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: radius,
          textTransform: 'none',
          boxShadow: 'none',
          fontWeight: 500,
          padding: '7px 16px',
          '&:hover': { boxShadow: 'none' },
        },
        sizeLarge: { padding: '10px 24px', fontSize: '0.9375rem' },
        sizeSmall: { padding: '4px 12px', fontSize: '0.8125rem' },
        outlined: { borderWidth: 1 },
      },
    },
    MuiIconButton: { styleOverrides: { root: { transition: 'background-color .2s ease, color .2s ease' } } },
    MuiFab: {
      styleOverrides: { root: { boxShadow: shadows.fab, '&:active': { boxShadow: shadows.fab } } },
    },
    MuiButtonGroup: { styleOverrides: { root: { borderRadius: radius, boxShadow: 'none' } } },

    /* ── Chips: soft pills, small type ───────────────────────────────── */
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 500, fontSize: '0.75rem', borderRadius: radius },
        sizeSmall: { height: 22, fontSize: '0.6875rem' },
      },
    },

    /* ── Form fields ─────────────────────────────────────────────────── */
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: inputRadius,
          '& .MuiOutlinedInput-notchedOutline': { borderColor: isDark ? base.grey[200] : base.grey[300] },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: isDark ? base.grey[300] : base.grey[400] },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderWidth: 1 },
        },
        input: { padding: '12px 14px', '&::placeholder': { color: base.text.secondary, opacity: 0.8 } },
        inputSizeSmall: { padding: '8px 14px' },
      },
    },
    MuiInputLabel: { styleOverrides: { root: { fontSize: '0.875rem' } } },
    MuiFormHelperText: { styleOverrides: { root: { marginLeft: 0 } } },
    MuiSelect: { styleOverrides: { icon: { color: base.text.secondary } } },
    MuiCheckbox: { styleOverrides: { root: { padding: 8 } } },
    MuiSlider: { styleOverrides: { rail: { opacity: 0.28 } } },
    MuiSwitch: { defaultProps: { color: 'primary' } },

    /* ── Tables ──────────────────────────────────────────────────────── */
    MuiTableCell: {
      styleOverrides: {
        root: { borderBottom: `1px solid ${base.divider}`, padding: '14px 16px', fontSize: '0.875rem' },
        head: { fontWeight: 600, fontSize: '0.9375rem', color: base.text.primary },
      },
    },
    MuiTableRow: {
      styleOverrides: { root: { '&.MuiTableRow-hover:hover': { backgroundColor: base.hover } } },
    },
    MuiTablePagination: { styleOverrides: { toolbar: { paddingLeft: 16 } } },

    /* ── Navigation / overlays ───────────────────────────────────────── */
    MuiTab: {
      styleOverrides: { root: { textTransform: 'none', fontWeight: 500, minHeight: 48, fontSize: '0.875rem' } },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          backgroundColor: isDark ? base.grey[100] : '#111C2D',
          fontSize: '0.8125rem',
          padding: '6px 10px',
          borderRadius: 10,
        },
        arrow: { color: isDark ? base.grey[100] : '#111C2D' },
      },
    },
    MuiMenu: {
      styleOverrides: { paper: { boxShadow: shadows.dropdown, borderRadius: Math.min(radius, 12) } },
    },
    MuiPopover: {
      styleOverrides: { paper: { boxShadow: shadows.dropdown, borderRadius: Math.min(radius, 12) } },
    },
    MuiDialog: { styleOverrides: { paper: { borderRadius: radius } } },
    MuiDrawer: { styleOverrides: { paper: { backgroundImage: 'none' } } },
    MuiListItemButton: {
      styleOverrides: { root: { transition: 'background-color .2s ease, color .2s ease' } },
    },
    MuiDivider: { styleOverrides: { root: { borderColor: base.divider } } },

    /* ── Feedback ────────────────────────────────────────────────────── */
    MuiLinearProgress: {
      styleOverrides: {
        root: { borderRadius: 6, height: 5, backgroundColor: isDark ? base.grey[200] : base.background.default },
        bar: { borderRadius: 6 },
      },
    },
    MuiAlert: { styleOverrides: { root: { borderRadius: Math.min(radius, 12), alignItems: 'center' } } },
    MuiAccordion: {
      styleOverrides: { root: { '&:before': { display: 'none' }, boxShadow: 'none' } },
    },
    MuiAvatar: { styleOverrides: { root: { fontSize: '0.875rem', fontWeight: 500 } } },
    MuiBadge: { styleOverrides: { badge: { fontWeight: 600 } } },
    MuiPaginationItem: { styleOverrides: { root: { borderRadius: Math.min(radius, 10) } } },
  };

  return theme;
};
