/**
 * ============================================================================
 *  COLOUR TOKENS
 * ============================================================================
 *  All base colours of the system. Every hex below was sampled from the
 *  reference screenshots after converting them from the capture monitor's
 *  ICC profile (BenQ GW2486TC) to sRGB, so they are web-accurate.
 *
 *  - `primary` / `secondary` are supplied by the active preset
 *    (see ./presets.ts) — they are NOT defined here.
 *  - Status colours (success / info / warning / error) are shared by every
 *    preset. Each has a `main` (icons, text, chart series) and a `light`
 *    (tinted backgrounds of chips, icon boxes, alerts).
 *  - Edit a value here and the whole UI updates (cards, chips, charts …).
 * ----------------------------------------------------------------------------
 */

export interface StatusColor {
  main: string;
  light: string;
  dark: string;
  contrastText: string;
}

export interface ModePalette {
  success: StatusColor;
  info: StatusColor;
  warning: StatusColor;
  error: StatusColor;
  grey: Record<100 | 200 | 300 | 400 | 500 | 600, string>;
  text: { primary: string; secondary: string; disabled: string };
  background: { default: string; paper: string; dark: string };
  divider: string;
  /** Hover tint for list rows, table rows and menu items. */
  hover: string;
  /** Sidebar section label colour (HOME, APPS …). */
  navCaption: string;
}

/** LIGHT MODE ——————————————————————————————————————————————————————————— */
export const lightPalette: ModePalette = {
  success: { main: '#4BD08B', light: '#DFFFF3', dark: '#3CB476', contrastText: '#FFFFFF' }, // [measured]
  info: { main: '#46CAEB', light: '#E1F5FA', dark: '#2FB1D2', contrastText: '#FFFFFF' }, //    [measured]
  warning: { main: '#F8C076', light: '#FFF6EA', dark: '#E6A853', contrastText: '#FFFFFF' }, // [measured]
  error: { main: '#FB977D', light: '#FFEDE9', dark: '#F27B5C', contrastText: '#FFFFFF' }, //   [measured]
  grey: {
    100: '#F2F6FA',
    200: '#EAEFF4',
    300: '#DFE5EF',
    400: '#7C8FAC',
    500: '#5A6A85',
    600: '#111C2D',
  },
  text: {
    primary: '#111C2D', //   [measured] headings & body
    secondary: '#707A82', // [measured] muted labels, captions
    disabled: '#A1AAB2',
  },
  background: {
    default: '#F0F5F9', // [measured] page background
    paper: '#FFFFFF', //   [measured] cards, sidebar, header
    dark: '#2A3547',
  },
  divider: '#E5EAEF', //   [measured] header separators, table rows
  hover: '#F6F9FC',
  navCaption: '#94979E', // [measured]
};

/** DARK MODE ———————————————————————————————————————————————————————————— */
export const darkPalette: ModePalette = {
  success: { main: '#4BD08B', light: '#1B3C47', dark: '#3CB476', contrastText: '#FFFFFF' }, // [measured]
  info: { main: '#46CAEB', light: '#223662', dark: '#2FB1D2', contrastText: '#FFFFFF' }, //    [measured]
  warning: { main: '#F8C076', light: '#4D3929', dark: '#E6A853', contrastText: '#FFFFFF' }, // [measured]
  error: { main: '#FB977D', light: '#4B313D', dark: '#F27B5C', contrastText: '#FFFFFF' },
  grey: {
    100: '#333F55',
    200: '#465670',
    300: '#7C8FAC',
    400: '#DFE5EF',
    500: '#EAEFF4',
    600: '#F2F6FA',
  },
  text: {
    primary: '#EAEFF4', //   [measured]
    secondary: '#7C8FAC',
    disabled: '#5A6A85',
  },
  background: {
    default: '#15273A', // [measured] page background
    paper: '#111C2D', //   [measured] cards, sidebar, header
    dark: '#1B2A3F',
  },
  divider: '#333F55',
  hover: '#1E2C42',
  navCaption: '#888E97', // [measured]
};

/** Shadow colours — tuned to the soft blue-grey card shadow in the captures. */
export const shadowTokens = {
  light: {
    card: '0px 12px 30px -2px rgba(58, 75, 116, 0.14)', // [measured] falloff ~8px
    dropdown: '0px 7px 30px 0px rgba(90, 114, 123, 0.11)',
    fab: '0px 6px 16px rgba(0, 133, 219, 0.35)',
    customizerOption: '0px 6px 20px -4px rgba(58, 75, 116, 0.16)',
  },
  dark: {
    card: '0px 12px 30px -2px rgba(0, 0, 0, 0.35)',
    dropdown: '0px 7px 30px 0px rgba(0, 0, 0, 0.45)',
    fab: '0px 6px 16px rgba(0, 0, 0, 0.45)',
    customizerOption: '0px 6px 20px -4px rgba(0, 0, 0, 0.5)',
  },
} as const;
