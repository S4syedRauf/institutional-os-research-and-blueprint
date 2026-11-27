/**
 * ============================================================================
 *  TYPOGRAPHY TOKENS
 * ============================================================================
 *  Font: Plus Jakarta Sans [measured] (bundled offline via @fontsource).
 *  The type scale mirrors the reference: card titles are h5 (18px / 600),
 *  card subtitles are subtitle2 (14px / 400, muted), body text is 14px.
 *
 *  ➜ Change the whole scale by editing `fontSizes` (rem, 1rem = 16px at 100 %).
 *  ➜ Change the font globally via the customizer or `DEFAULT_CUSTOMIZER`.
 * ----------------------------------------------------------------------------
 */
import type { TypographyVariantsOptions } from '@mui/material/styles';
import type { FontFamilyId } from '@/config/theme.config';

/** Font stacks selectable in the customizer → "Font Family". */
export const FONT_FAMILIES: Record<FontFamilyId, { label: string; stack: string }> = {
  'plus-jakarta': { label: 'Plus Jakarta Sans', stack: "'Plus Jakarta Sans', sans-serif" },
  inter: { label: 'Inter / System UI', stack: "Inter, 'Segoe UI', Roboto, sans-serif" },
  system: {
    label: 'System default',
    stack: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  },
};

/** Type scale (rem). [measured] at 1920px capture width. */
export const fontSizes = {
  h1: '2.25rem', //    36px — auth / landing hero
  h2: '1.875rem', //   30px — landing section titles
  h3: '1.5rem', //     24px — big KPI numbers
  h4: '1.3125rem', //  21px — page titles in breadcrumb card
  h5: '1.125rem', //   18px — card titles ("Payments", "Total Orders")
  h6: '1rem', //       16px — sub titles, list headings
  body1: '0.875rem', // 14px — default text
  body2: '0.75rem', //  12px — helper text, small captions
  subtitle1: '0.875rem',
  subtitle2: '0.875rem',
  button: '0.875rem',
  caption: '0.75rem',
  overline: '0.75rem',
};

export const buildTypography = (fontFamily: FontFamilyId, scale = 1): TypographyVariantsOptions => ({
  fontFamily: FONT_FAMILIES[fontFamily].stack,
  htmlFontSize: 16,
  fontSize: 14 * scale,
  h1: { fontWeight: 600, fontSize: fontSizes.h1, lineHeight: '2.75rem' },
  h2: { fontWeight: 600, fontSize: fontSizes.h2, lineHeight: '2.25rem' },
  h3: { fontWeight: 600, fontSize: fontSizes.h3, lineHeight: '1.75rem' },
  h4: { fontWeight: 600, fontSize: fontSizes.h4, lineHeight: '1.6rem' },
  h5: { fontWeight: 600, fontSize: fontSizes.h5, lineHeight: '1.6rem' },
  h6: { fontWeight: 600, fontSize: fontSizes.h6, lineHeight: '1.2rem' },
  button: { textTransform: 'none', fontWeight: 500, fontSize: fontSizes.button },
  body1: { fontSize: fontSizes.body1, fontWeight: 400, lineHeight: '1.334rem' },
  body2: { fontSize: fontSizes.body2, letterSpacing: '0rem', fontWeight: 400, lineHeight: '1rem' },
  subtitle1: { fontSize: fontSizes.subtitle1, fontWeight: 400 },
  subtitle2: { fontSize: fontSizes.subtitle2, fontWeight: 400 },
  caption: { fontSize: fontSizes.caption, fontWeight: 400 },
  overline: { fontSize: fontSizes.overline, fontWeight: 600, letterSpacing: '0.04em' },
});
