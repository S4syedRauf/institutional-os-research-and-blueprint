/**
 * institution-os shared blocks — small, generic pieces used by several ios
 * modules, built only from Spike Admin patterns and theme tokens.
 * ----------------------------------------------------------------------------
 * Spike source patterns:
 *   • TonePill    — "tinted pill" recipe, docs/CONVENTIONS.md §5
 *                   (bgcolor '<color>.light', color '<color>.main'), sized like
 *                   react-tables/components/TableVisuals.tsx StatusChip.
 *   • InitialsAvatar — circle avatar sized like TableVisuals AvatarCell (34px)
 *                   using the tinted-pill colours instead of template photos.
 *   • PersonCell  — TableVisuals AvatarCell layout (14px/600 name + 12px muted).
 *   • IconTile    — dashboards OrderStat round icon tile (38px, tone.light bg).
 *   • PathChip    — monospace ltree path in a secondary pill.
 *   • EmptyState / LoadingRows — Spike NotCaptured layout, compact.
 *   • KpiCard     — dashboards stat card: DashboardCard p 3, 1rem/600 title,
 *                   muted subtitle, IconTile on the end side, 1.75rem value.
 *   • Ltr         — <bdi dir="ltr"> isolate for Latin tokens (dates, ranges)
 *                   so RTL layouts keep "20 Nov 2026" in reading order while
 *                   the cell itself still aligns to the RTL start edge.
 * Customise: tone mapping lives in ./labels.ts.
 */
import type { ReactNode } from 'react';
import { Box, Skeleton, Stack, Typography } from '@mui/material';
import { SolarIcon } from '@/icons';
import { DashboardCard } from '@/components/shared';

export type Tone = 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info';

export const TonePill = ({ tone, children }: { tone: Tone; children: ReactNode }) => (
  <Box
    component="span"
    sx={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 0.5,
      px: 1,
      py: 0.35,
      borderRadius: 1,
      bgcolor: `${tone}.light`,
      color: `${tone}.main`,
      fontSize: '0.6875rem',
      fontWeight: 500,
      lineHeight: 1.25,
      whiteSpace: 'nowrap',
    }}
  >
    {children}
  </Box>
);

const AVATAR_TONES: Tone[] = ['primary', 'success', 'warning', 'info', 'error', 'secondary'];

/** Stable tone per name so the same person always gets the same colour. */
export const toneFor = (seed: string): Tone => {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_TONES[h % AVATAR_TONES.length];
};

export const initials = (given: string, family: string) => `${given[0] ?? ''}${family[0] ?? ''}`.toUpperCase();

export const InitialsAvatar = ({ given, family, size = 34 }: { given: string; family: string; size?: number }) => {
  const tone = toneFor(`${given} ${family}`);
  return (
    <Box
      aria-hidden="true"
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: '50%',
        display: 'grid',
        placeItems: 'center',
        bgcolor: `${tone}.light`,
        color: `${tone}.main`,
        fontSize: size >= 48 ? '1rem' : '0.75rem',
        fontWeight: 600,
      }}
    >
      {initials(given, family)}
    </Box>
  );
};

export const PersonCell = ({ given, family, secondary }: { given: string; family: string; secondary?: ReactNode }) => (
  <Stack direction="row" alignItems="center" spacing={1.25} sx={{ minWidth: 0 }}>
    <InitialsAvatar given={given} family={family} />
    <Box sx={{ minWidth: 0 }}>
      <Typography sx={{ fontSize: '0.875rem', fontWeight: 600, lineHeight: 1.25, whiteSpace: 'nowrap' }}>
        {given} {family}
      </Typography>
      {secondary && (
        <Typography color="text.secondary" noWrap sx={{ fontSize: '0.75rem', lineHeight: 1.2 }}>
          {secondary}
        </Typography>
      )}
    </Box>
  </Stack>
);

export const IconTile = ({ icon, tone, size = 38 }: { icon: `solar:${string}`; tone: Tone; size?: number }) => (
  <Box sx={{ width: size, height: size, flexShrink: 0, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: `${tone}.light`, color: `${tone}.main` }}>
    <SolarIcon icon={icon} size={Math.round(size * 0.55)} />
  </Box>
);

/** Bidi isolate: keeps a Latin token (date, range, code) in LTR reading order inside RTL layouts. */
export const Ltr = ({ children }: { children: ReactNode }) => <bdi dir="ltr">{children}</bdi>;

export const PathChip = ({ path }: { path: string }) => (
  <Box
    component="code"
    sx={{ px: 0.75, py: 0.25, borderRadius: 1, bgcolor: 'grey.100', color: 'text.secondary', fontSize: '0.75rem', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', whiteSpace: 'nowrap' }}
  >
    {path}
  </Box>
);

export const EmptyState = ({ icon, title, children }: { icon: `solar:${string}`; title: string; children?: ReactNode }) => (
  <Stack alignItems="center" spacing={1.5} sx={{ py: 6, textAlign: 'center' }}>
    <IconTile icon={icon} tone="primary" size={64} />
    <Typography variant="h5">{title}</Typography>
    {children && (
      <Typography color="text.secondary" sx={{ maxWidth: 460 }}>
        {children}
      </Typography>
    )}
  </Stack>
);

export const LoadingRows = ({ rows = 5 }: { rows?: number }) => (
  <Stack spacing={1.5} sx={{ p: 3 }} aria-label="Loading">
    {Array.from({ length: rows }, (_, i) => (
      <Skeleton key={i} variant="rounded" height={40} />
    ))}
  </Stack>
);

export const ErrorState = ({ error }: { error: Error }) => (
  <EmptyState icon="solar:danger-triangle-line-duotone" title="Could not load this data">
    {error.message}
  </EmptyState>
);

export const KpiCard = ({ title, value, subtitle, icon, tone }: { title: string; value: number | string; subtitle: string; icon: `solar:${string}`; tone: Tone }) => (
  <DashboardCard contentSx={{ p: 3, '&:last-child': { pb: 3 } }}>
    <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
      <Box>
        <Typography variant="h6" sx={{ fontSize: '1rem', lineHeight: 1.25 }}>{title}</Typography>
        <Typography variant="body2" color="text.secondary">{subtitle}</Typography>
      </Box>
      <IconTile icon={icon} tone={tone} />
    </Stack>
    <Typography sx={{ fontSize: '1.75rem', fontWeight: 600, mt: 2 }}>{value}</Typography>
  </DashboardCard>
);
