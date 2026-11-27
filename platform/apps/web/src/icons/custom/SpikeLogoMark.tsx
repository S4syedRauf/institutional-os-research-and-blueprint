/**
 * SpikeLogoMark — the rocket logo next to "Spike Admin" in the sidebar.
 * -------------------------------------------------------------------
 * [measured] 002: 32×32 mark, tilted rocket body in primary (#0085DB), white
 * round window, two light fins (#5BC8FA on the default blue preset; other
 * presets use a lightened primary) so the mark re-tints with the theme.
 *
 * Replace this SVG with your own brand mark (keep the props signature), or
 * swap it for an uploaded image. Recommended source asset: square SVG,
 * 32×32 viewBox, 2 colours.
 */
import { lighten, useTheme } from '@mui/material/styles';

export interface CustomIconProps {
  size?: number;
  className?: string;
}

const SpikeLogoMark = ({ size = 32, className }: CustomIconProps) => {
  const theme = useTheme();
  const main = theme.palette.primary.main;
  /* [measured] fins are #5BC8FA with the default blue; derived otherwise. */
  const fin = main.toUpperCase() === '#0085DB' ? '#5BC8FA' : lighten(main, 0.4);
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      {/* Left fin */}
      <path d="M0.8 17.5 6.5 10.5 13 9.5 8.5 19Z" fill={fin} />
      {/* Bottom fin */}
      <path d="M14.5 31.2 21.5 25.5 22.5 19 13 23.5Z" fill={fin} />
      {/* Body */}
      <ellipse cx="19.5" cy="12.5" rx="15.6" ry="8.6" transform="rotate(-45 19.5 12.5)" fill={main} />
      {/* Window */}
      <circle cx="24" cy="8" r="2.6" fill="#FFFFFF" />
    </svg>
  );
};

export default SpikeLogoMark;
