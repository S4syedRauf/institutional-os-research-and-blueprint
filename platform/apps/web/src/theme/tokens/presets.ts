/**
 * ============================================================================
 *  THEME COLOUR PRESETS  (Settings drawer → "Theme Colors")
 * ============================================================================
 *  The first six presets are the exact swatches shown in the reference
 *  customizer (screenshot 145) [measured]. The next six are additional brand
 *  options, followed by CUSTOM_THEME which reads the colour picker values.
 *
 *  Each preset defines primary + secondary for light AND dark mode, because a
 *  tinted background (`light`) must be very pale in light mode and deep in
 *  dark mode to keep contrast.
 *
 *  ➜ To add a preset: copy one object, give it a new id (also add the id to
 *    `ThemePresetId` in src/config/theme.config.ts) — the swatch appears in the
 *    customizer automatically.
 * ----------------------------------------------------------------------------
 */
import type { ThemePresetId } from '@/config/theme.config';

export interface PresetColor {
  main: string;
  light: string;
  dark: string;
  contrastText: string;
}

export interface ThemePreset {
  id: ThemePresetId;
  label: string;
  /** `true` = one of the six original swatches from the reference UI. */
  original: boolean;
  light: { primary: PresetColor; secondary: PresetColor };
  dark: { primary: PresetColor; secondary: PresetColor };
}

const c = (main: string, light: string, dark: string, contrastText = '#FFFFFF'): PresetColor => ({
  main,
  light,
  dark,
  contrastText,
});

/**
 * [measured] In the reference UI "secondary" is a NEUTRAL GREY, not a colour:
 * Contacts badge, Notes / Account Setting / Candlestick active pills and
 * pie-chart "series B" all use #707A82 on a #E7ECF0 tint. The six original
 * presets therefore share this neutral secondary. (Info = #46CAEB is a
 * separate palette key.)
 */
const SECONDARY_LIGHT = c('#707A82', '#E7ECF0', '#5F6870');
const SECONDARY_DARK = c('#707A82', '#2A3747', '#5F6870');

export const THEME_PRESETS: ThemePreset[] = [
  // ─── Original six (measured from the customizer swatches) ────────────────
  {
    id: 'BLUE_THEME',
    label: 'Blue (default)',
    original: true,
    light: { primary: c('#0085DB', '#E5F3FB', '#0074BA'), secondary: SECONDARY_LIGHT },
    dark: { primary: c('#0085DB', '#253662', '#0074BA'), secondary: SECONDARY_DARK },
  },
  {
    id: 'AQUA_THEME',
    label: 'Aqua',
    original: true,
    light: { primary: c('#0174BA', '#EBF3FE', '#00639E'), secondary: SECONDARY_LIGHT },
    dark: { primary: c('#0174BA', '#103C65', '#00639E'), secondary: SECONDARY_DARK },
  },
  {
    id: 'PURPLE_THEME',
    label: 'Purple',
    original: true,
    light: { primary: c('#763EBD', '#F2ECF9', '#6E35B7'), secondary: SECONDARY_LIGHT },
    dark: { primary: c('#763EBD', '#26153C', '#6E35B7'), secondary: SECONDARY_DARK },
  },
  {
    id: 'GREEN_THEME',
    label: 'Green',
    original: true,
    light: { primary: c('#097EA4', '#E6F6FA', '#056B8C'), secondary: SECONDARY_LIGHT },
    dark: { primary: c('#097EA4', '#0B3E49', '#056B8C'), secondary: SECONDARY_DARK },
  },
  {
    id: 'CYAN_THEME',
    label: 'Cyan',
    original: true,
    light: { primary: c('#01C0C8', '#EBF9FA', '#00A9B0'), secondary: SECONDARY_LIGHT },
    dark: { primary: c('#01C0C8', '#003638', '#00A9B0'), secondary: SECONDARY_DARK },
  },
  {
    id: 'ORANGE_THEME',
    label: 'Orange',
    original: true,
    light: { primary: c('#FA896B', '#FDEDE8', '#F48162'), secondary: SECONDARY_LIGHT },
    dark: { primary: c('#FA896B', '#402E32', '#F48162'), secondary: SECONDARY_DARK },
  },
  // ─── Additional presets (extend the palette for other brands) ────────────
  {
    id: 'INDIGO_THEME',
    label: 'Indigo',
    original: false,
    light: { primary: c('#4F46E5', '#EEF0FF', '#4338CA'), secondary: c('#06B6D4', '#E6FAFD', '#0891B2') },
    dark: { primary: c('#6366F1', '#272A5C', '#4F46E5'), secondary: c('#22D3EE', '#0E3A46', '#06B6D4') },
  },
  {
    id: 'ROSE_THEME',
    label: 'Rose',
    original: false,
    light: { primary: c('#E11D74', '#FDE8F1', '#BE185D'), secondary: c('#7C3AED', '#F1EAFE', '#6D28D9') },
    dark: { primary: c('#EC4899', '#4A1D33', '#DB2777'), secondary: c('#8B5CF6', '#2E2252', '#7C3AED') },
  },
  {
    id: 'EMERALD_THEME',
    label: 'Emerald',
    original: false,
    light: { primary: c('#059669', '#E3F7EF', '#047857'), secondary: c('#0EA5E9', '#E3F4FD', '#0284C7') },
    dark: { primary: c('#10B981', '#0F3B30', '#059669'), secondary: c('#38BDF8', '#0E3550', '#0EA5E9') },
  },
  {
    id: 'AMBER_THEME',
    label: 'Amber',
    original: false,
    light: { primary: c('#D97706', '#FEF3E2', '#B45309'), secondary: c('#2563EB', '#E8EFFE', '#1D4ED8') },
    dark: { primary: c('#F59E0B', '#45321A', '#D97706'), secondary: c('#3B82F6', '#1C2E55', '#2563EB') },
  },
  {
    id: 'SLATE_THEME',
    label: 'Slate',
    original: false,
    light: { primary: c('#334155', '#E9EDF3', '#1E293B'), secondary: c('#0EA5E9', '#E3F4FD', '#0284C7') },
    dark: { primary: c('#94A3B8', '#2A3647', '#64748B'), secondary: c('#38BDF8', '#0E3550', '#0EA5E9') },
  },
  {
    id: 'CRIMSON_THEME',
    label: 'Crimson',
    original: false,
    light: { primary: c('#DC2626', '#FDEAEA', '#B91C1C'), secondary: c('#F59E0B', '#FEF4E1', '#D97706') },
    dark: { primary: c('#EF4444', '#4A2026', '#DC2626'), secondary: c('#FBBF24', '#45361A', '#F59E0B') },
  },
];

/* ---------------------------------------------------------------------------
 * Helpers used by CUSTOM_THEME to derive light/dark tints from one hex value.
 * ------------------------------------------------------------------------- */
const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
const hexToRgb = (hex: string) => {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
};
const rgbToHex = (r: number, g: number, b: number) =>
  '#' + [r, g, b].map((v) => clamp(v).toString(16).padStart(2, '0')).join('').toUpperCase();

/** Mix `hex` with `target` by `amount` (0–1). */
export const mix = (hex: string, target: string, amount: number) => {
  const a = hexToRgb(hex);
  const b = hexToRgb(target);
  return rgbToHex(a.r + (b.r - a.r) * amount, a.g + (b.g - a.g) * amount, a.b + (b.b - a.b) * amount);
};

/** Build a full preset object from two hex values (colour picker). */
export const buildCustomPreset = (primary: string, secondary: string): ThemePreset => ({
  id: 'CUSTOM_THEME',
  label: 'Custom',
  original: false,
  light: {
    primary: c(primary, mix(primary, '#FFFFFF', 0.9), mix(primary, '#000000', 0.12)),
    secondary: c(secondary, mix(secondary, '#FFFFFF', 0.9), mix(secondary, '#000000', 0.12)),
  },
  dark: {
    primary: c(primary, mix(primary, '#111C2D', 0.72), mix(primary, '#000000', 0.12)),
    secondary: c(secondary, mix(secondary, '#111C2D', 0.72), mix(secondary, '#000000', 0.12)),
  },
});

export const getPreset = (id: ThemePresetId, customPrimary: string, customSecondary: string): ThemePreset =>
  id === 'CUSTOM_THEME'
    ? buildCustomPreset(customPrimary, customSecondary)
    : (THEME_PRESETS.find((p) => p.id === id) ?? THEME_PRESETS[0]);
