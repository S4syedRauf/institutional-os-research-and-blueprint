/**
 * ExampleIcon — template for adding your own icons.
 * -------------------------------------------------
 * Copy this file, rename it (e.g. IconHome.tsx), paste your SVG paths, then
 * register it in src/icons/index.ts:
 *     export { default as IconHome } from './custom/IconHome';
 *
 * Keep the same props as Tabler icons so it is a drop-in replacement:
 *   size   – width/height in px (default 24)
 *   stroke – stroke width (Tabler default 2; this system mostly uses 1.5)
 *   color  – defaults to `currentColor` so it inherits text colour
 */
import type { SVGProps } from 'react';

export interface ExampleIconProps extends Omit<SVGProps<SVGSVGElement>, 'stroke'> {
  size?: number;
  stroke?: number;
  color?: string;
}

const ExampleIcon = ({ size = 24, stroke = 1.5, color = 'currentColor', ...rest }: ExampleIconProps) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth={stroke}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    {...rest}
  >
    {/* Replace these paths with your own artwork (24×24 grid). */}
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8v8M8 12h8" />
  </svg>
);

export default ExampleIcon;
