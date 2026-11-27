/**
 * Header building blocks shared by every header widget.
 *  • HeaderIconButton — 42px round icon button. [measured] 002: 24px icons,
 *    57px pitch (42px button + 15px gap); hover = primary tint.
 *  • dropdownPaper    — slotProps for the header Popovers (shadow, radius,
 *    width). Every dropdown opens directly under its trigger.
 */
import { forwardRef } from 'react';
import { IconButton, type IconButtonProps, type PopoverProps } from '@mui/material';

export const HeaderIconButton = forwardRef<HTMLButtonElement, IconButtonProps>(({ sx, ...props }, ref) => (
  <IconButton
    ref={ref}
    {...props}
    sx={[
      {
        width: 42,
        height: 42,
        color: 'text.primary',
        '&:hover, &[aria-expanded="true"]': { bgcolor: 'primary.light', color: 'primary.main' },
      },
      ...(Array.isArray(sx) ? sx : [sx]),
    ]}
  />
));
HeaderIconButton.displayName = 'HeaderIconButton';

/** Common Popover placement + paper styling for header dropdowns. */
export const dropdownProps = (width: number): Partial<PopoverProps> => ({
  anchorOrigin: { horizontal: 'center', vertical: 'bottom' },
  transformOrigin: { horizontal: 'center', vertical: 'top' },
  disableScrollLock: true,
  slotProps: {
    paper: {
      sx: (t) => ({
        width,
        maxWidth: 'calc(100vw - 32px)',
        mt: '0px',
        border: `1px solid ${t.palette.divider}`,
        boxShadow: t.tokens.shadows.dropdown,
        borderRadius: `${Math.min(t.tokens.radius, 12)}px`,
      }),
    },
  },
});
