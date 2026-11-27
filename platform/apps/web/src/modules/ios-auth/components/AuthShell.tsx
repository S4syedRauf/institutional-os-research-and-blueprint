/**
 * AuthShell — blank-layout canvas for institution-os sign-in screens.
 * ----------------------------------------------------------------------------
 * Spike source: src/modules/auth/components/AuthShell.tsx (copied pattern):
 * full-viewport background.default canvas, cyan organic blob (info.main,
 * upper end side) and coral circle (error.main, lower start side) at 0.88
 * opacity, centred Card with the Spike login width (1128px) and soft shadow,
 * AuthBrand (logo mark + product name) and AuthIllustration (ImageSlot).
 * Adaptations: brand → IosLogoMark + BRAND.name linking to /auth/sign-in;
 * illustration id → ios-auth.signin.hero (original SVG); the card height is a
 * min-height and the grid collapses to one column below md so the form never
 * clips on phones; blobs use inset-inline so they mirror in RTL.
 * Customise: CARD_WIDTHS, blob constants.
 */
import type { ReactNode } from 'react';
import { Box, Card, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { IosLogoMark } from '@/icons';
import ImageSlot from '@/components/shared/ImageSlot';
import { BRAND } from '@/config/theme.config';

const CARD_WIDTHS = { login: 1128, compact: 450 }; // [Spike AuthShell measured]
export type AuthCardVariant = keyof typeof CARD_WIDTHS;

export const AuthBrand = ({ centered = false }: { centered?: boolean }) => (
  <Stack direction="row" alignItems="center" spacing={1} component={RouterLink} to="/auth/sign-in" sx={{ color: 'text.primary', textDecoration: 'none', width: 'fit-content', ...(centered ? { mx: 'auto' } : {}) }}>
    <IosLogoMark size={31} />
    <Typography sx={{ fontSize: '1.125rem', lineHeight: 1, fontWeight: 600 }}>{BRAND.name}</Typography>
  </Stack>
);

export const AuthIllustration = ({ width = 390, height = 360 }: { width?: number; height?: number }) => (
  <ImageSlot id="ios-auth.signin.hero" width={width} height={height} fit="contain" alt="Secure institution sign-in illustration" sx={{ backgroundColor: 'transparent', border: 0 }} />
);

const AuthShell = ({ variant, children }: { variant: AuthCardVariant; children: ReactNode }) => (
  <Box sx={{ minHeight: '100vh', position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', px: { xs: 2, sm: 3 }, py: 3, bgcolor: 'background.default' }}>
    <Box aria-hidden="true" sx={{ position: 'absolute', width: { xs: 170, md: 300 }, height: { xs: 170, md: 310 }, top: { xs: 55, md: 20 }, insetInlineEnd: { xs: -28, md: 260 }, borderRadius: '45% 55% 40% 60%', bgcolor: 'info.main', opacity: 0.88, transform: 'rotate(-14deg)' }} />
    <Box aria-hidden="true" sx={{ position: 'absolute', width: { xs: 165, md: 300 }, height: { xs: 165, md: 300 }, bottom: { xs: -28, md: 38 }, insetInlineStart: { xs: -28, md: 260 }, borderRadius: '50%', bgcolor: 'error.main', opacity: 0.88 }} />
    <Card sx={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: CARD_WIDTHS[variant], minHeight: variant === 'login' ? { md: 710 } : 0, boxShadow: '0 10px 36px rgba(80, 105, 148, 0.12)', overflow: 'hidden' }}>
      {children}
    </Card>
  </Box>
);

export default AuthShell;
