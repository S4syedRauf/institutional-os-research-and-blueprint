/**
 * ============================================================================
 *  <ImageSlot />  —  every image in the system goes through this component
 * ============================================================================
 *
 *    <ImageSlot id="dashboards.welcome.character" />
 *    <ImageSlot id="shell.user.avatar" width={40} height={40} shape="circle" />
 *
 *  Behaviour
 *  ---------
 *  • Looks the id up in the IMAGE_REGISTRY (src/assets/imageRegistry.ts).
 *  • If the spec has `src` (or you pass `src`), the real image is rendered
 *    with `object-fit` (default `cover`).
 *  • Otherwise a themed placeholder is drawn at the exact display size. When
 *    "Show image specs" is ON in the customizer, it prints the slot id and
 *    the recommended export size so you know exactly what to upload.
 *  • If the image fails to load it falls back to the placeholder.
 *
 *  Uploading your image
 *  --------------------
 *  1. Save the file at the spec's `suggestedPath` (inside /public).
 *  2. Set `src: '/images/…'` on the spec in the module's images.ts.
 *  That is all — every screen using the slot updates.
 * ----------------------------------------------------------------------------
 */
import { useState, type CSSProperties } from 'react';
import { Box, Tooltip, Typography, type SxProps, type Theme } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { IconPhoto, IconUser } from '@/icons';
import { getImageSpec } from '@/assets/imageRegistry';
import { useCustomizer } from '@/context/CustomizerContext';

export interface ImageSlotProps {
  /** Spec id from the image registry. */
  id: string;
  /** Override display width (px or CSS string). Defaults to the spec. */
  width?: number | string;
  /** Override display height (px or CSS string). Defaults to the spec. */
  height?: number | string;
  /** Visual crop of the slot. */
  shape?: 'rect' | 'rounded' | 'circle';
  /** Override the image URL (e.g. data from an API). */
  src?: string;
  fit?: CSSProperties['objectFit'];
  alt?: string;
  sx?: SxProps<Theme>;
  /** Hide the text label even when specs are enabled (tiny slots). */
  compact?: boolean;
}

const toCss = (v: number | string | 'fluid' | undefined, fallback: string) =>
  v === undefined || v === 'fluid' ? fallback : typeof v === 'number' ? `${v}px` : v;

const ImageSlot = ({ id, width, height, shape = 'rounded', src, fit = 'cover', alt, sx, compact }: ImageSlotProps) => {
  const theme = useTheme();
  const { state } = useCustomizer();
  const spec = getImageSpec(id);
  const [failed, setFailed] = useState(false);

  const w = toCss(width ?? spec?.displaySize.width, '100%');
  const h = toCss(height ?? spec?.displaySize.height, '100%');
  const url = src ?? spec?.src;
  const radius = shape === 'circle' ? '50%' : shape === 'rounded' ? `${Math.min(theme.tokens.radius, 12)}px` : 0;
  const numericW = typeof width === 'number' ? width : typeof spec?.displaySize.width === 'number' ? spec.displaySize.width : 200;
  const isTiny = compact || numericW < 72;

  if (url && !failed) {
    return (
      <Box
        component="img"
        src={url}
        alt={alt ?? spec?.alt ?? id}
        loading="lazy"
        onError={() => setFailed(true)}
        sx={{ width: w, height: h, objectFit: fit, borderRadius: radius, display: 'block', flexShrink: 0, ...sx }}
      />
    );
  }

  /* ── Placeholder ─────────────────────────────────────────────────────── */
  const Icon = spec?.kind === 'avatar' ? IconUser : IconPhoto;
  const label = spec
    ? `${spec.recommendedSize.width}×${spec.recommendedSize.height} · ${spec.formats[0].toUpperCase()}`
    : 'unregistered slot';

  return (
    <Tooltip
      arrow
      title={
        spec ? (
          <Box sx={{ p: 0.5 }}>
            <Typography variant="caption" sx={{ display: 'block', fontWeight: 600 }}>
              {spec.id}
            </Typography>
            <Typography variant="caption" sx={{ display: 'block' }}>
              {spec.description}
            </Typography>
            <Typography variant="caption" sx={{ display: 'block', opacity: 0.8 }}>
              Export {label} · {spec.aspectRatio} · {spec.transparent ? 'transparent' : 'opaque'}
            </Typography>
            <Typography variant="caption" sx={{ display: 'block', opacity: 0.8 }}>
              → {spec.suggestedPath}
            </Typography>
          </Box>
        ) : (
          `No ImageSpec registered for "${id}"`
        )
      }
    >
      <Box
        role="img"
        aria-label={alt ?? spec?.alt ?? id}
        sx={{
          width: w,
          height: h,
          flexShrink: 0,
          borderRadius: radius,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 0.5,
          color: theme.palette.primary.main,
          background: `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.14)} 0%, ${alpha(
            theme.palette.secondary.main,
            0.16,
          )} 100%)`,
          border: `1px dashed ${alpha(theme.palette.primary.main, 0.35)}`,
          textAlign: 'center',
          ...sx,
        }}
      >
        <Icon size={isTiny ? 16 : 28} stroke={1.5} />
        {state.showImageSpecs && !isTiny && (
          <>
            <Typography variant="caption" sx={{ fontWeight: 600, lineHeight: 1.2, px: 1, wordBreak: 'break-all' }}>
              {id}
            </Typography>
            <Typography variant="caption" sx={{ opacity: 0.8, lineHeight: 1.2 }}>
              {label}
            </Typography>
          </>
        )}
      </Box>
    </Tooltip>
  );
};

export default ImageSlot;
