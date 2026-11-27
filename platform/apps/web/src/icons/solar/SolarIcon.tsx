/**
 * ============================================================================
 *  <SolarIcon />  —  Iconify "Solar" icons, bundled offline
 * ============================================================================
 *  The Spike reference UI draws most icons with the Solar set
 *  (https://icon-sets.iconify.design/solar/) — mainly the `*-line-duotone`
 *  style (outline + 50 % opacity fill). Usage:
 *
 *    import { SolarIcon } from '@/icons';
 *    <SolarIcon icon="solar:widget-add-line-duotone" size={21} />
 *
 *  • The name MUST be a plain string literal ("solar:…") so the subset
 *    builder (scripts/build-solar-subset.mjs) can find it.
 *  • Colour follows `currentColor` → set `color` on a parent or via `sx`.
 *  • To swap an icon: change the name. To use your own SVG instead, see
 *    src/icons/index.ts ("HOW TO REPLACE AN ICON").
 * ----------------------------------------------------------------------------
 */
import { addCollection, Icon } from '@iconify/react';
import type { IconifyJSON } from '@iconify/types';
import { Box, type SxProps, type Theme } from '@mui/material';
import subset from './solar-subset.json';

addCollection(subset as unknown as IconifyJSON);

export interface SolarIconProps {
  /** Full Iconify name, e.g. "solar:screencast-2-line-duotone". */
  icon: `solar:${string}`;
  /** Width & height in px. Sidebar = 21, header = 22/24, cards = 20–24. */
  size?: number | string;
  color?: string;
  className?: string;
  sx?: SxProps<Theme>;
  /** Rotate/flip (handy for RTL arrows). */
  flip?: 'horizontal' | 'vertical';
}

export const SolarIcon = ({ icon, size = 20, color, className, sx, flip }: SolarIconProps) => (
  <Box
    component="span"
    className={className}
    sx={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color, lineHeight: 0, flexShrink: 0, ...sx }}
  >
    <Icon icon={icon} width={size} height={size} flip={flip} />
  </Box>
);

export default SolarIcon;
