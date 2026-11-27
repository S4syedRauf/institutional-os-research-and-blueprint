/**
 * IosLogoMark — institution-os brand mark (sidebar, horizontal header, auth).
 * -------------------------------------------------------------------------
 * Same props contract and 32×32 viewBox as Spike's SpikeLogoMark, so the
 * Spike Logo component renders it unchanged. Original artwork: a stacked
 * "spine" of three rounded blocks (group › institution › campus) inside a
 * rounded square, tinted from theme.palette.primary so every colour preset
 * and dark mode re-tints it. No template artwork is used.
 * Customise: replace the paths, keep the props.
 */
import { lighten, useTheme } from '@mui/material/styles';

export interface CustomIconProps {
  size?: number;
  className?: string;
}

const IosLogoMark = ({ size = 32, className }: CustomIconProps) => {
  const theme = useTheme();
  const main = theme.palette.primary.main;
  const soft = lighten(main, 0.45);
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="9" fill={main} />
      <rect x="8" y="7" width="16" height="4.5" rx="2.25" fill="#FFFFFF" />
      <rect x="8" y="13.75" width="12" height="4.5" rx="2.25" fill={soft} />
      <rect x="8" y="20.5" width="8" height="4.5" rx="2.25" fill="#FFFFFF" />
    </svg>
  );
};

export default IosLogoMark;
