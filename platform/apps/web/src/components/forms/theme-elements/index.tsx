/**
 * ============================================================================
 *  THEME FORM ELEMENTS — consistent inputs used across all modules
 * ============================================================================
 *  CustomFormLabel   – 14px / 600 label placed ABOVE fields (subtitle1,
 *                      line-height 1.75 ⇒ 24.5px box, mt 25px, mb 5px).
 *                      [measured] 018/019: input bottom → next label cap = 33px,
 *                      label cap bottom → input top = 13px. Pass sx={{ mt: 0 }}
 *                      for the first label in a card / grid cell.
 *  CustomTextField   – outlined TextField, muted placeholder, themed border
 *                      (default size = 44px tall; size="small" = 36px — only
 *                      use small where the reference shows a compact field)
 *  CustomSelect      – outlined Select with the same height as text fields
 *  CustomCheckbox    – rounded square checkbox with primary fill when checked
 *  CustomRadio       – radio with primary dot
 *  CustomSwitch      – Spike "Custom" switch: rounded-square track + thumb
 *                      (Form Elements › Switch 063, Account Settings 019)
 *
 *  Modules may wrap these, but should not fork them, so a change here
 *  (e.g. field height) propagates to every form in the system.
 * ----------------------------------------------------------------------------
 */
import { Checkbox, FormLabel, Radio, Select, Switch, TextField, type CheckboxProps, type RadioProps, type SelectProps, type SwitchProps, type TextFieldProps } from '@mui/material';
import { alpha, styled } from '@mui/material/styles';
import type { ComponentProps } from 'react';

export const CustomFormLabel = styled((props: ComponentProps<typeof FormLabel>) => (
  <FormLabel {...props} sx={{ display: 'block', ...props.sx }} />
))(({ theme }) => ({
  marginBottom: 5,
  marginTop: 25,
  display: 'block',
  fontWeight: 600,
  fontSize: '0.875rem',
  lineHeight: 1.75,
  color: theme.palette.text.primary,
  '&.Mui-focused': { color: theme.palette.text.primary },
}));

export const CustomTextField = styled((props: TextFieldProps) => <TextField {...props} />)(({ theme }) => ({
  '& .MuiOutlinedInput-input::placeholder': { color: theme.palette.text.secondary, opacity: 0.8 },
  '& .Mui-disabled .MuiOutlinedInput-notchedOutline': { borderColor: theme.palette.grey[200] },
}));

export const CustomSelect = styled((props: SelectProps) => <Select {...props} />)(() => ({
  '& .MuiSelect-select': { paddingTop: 12, paddingBottom: 12 },
}));

const BpIcon = styled('span')(({ theme }) => ({
  borderRadius: 4,
  width: 19,
  height: 19,
  marginLeft: 1,
  boxShadow: `inset 0 0 0 1px ${theme.palette.mode === 'dark' ? theme.palette.grey[200] : theme.palette.grey[300]}`,
  backgroundColor: 'transparent',
}));
const BpCheckedIcon = styled(BpIcon)(({ theme }) => ({
  boxShadow: 'none',
  backgroundColor: theme.palette.primary.main,
  '&:before': {
    display: 'block',
    width: 19,
    height: 19,
    backgroundImage:
      "url(\"data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath fill-rule='evenodd' clip-rule='evenodd' d='M12 5c-.28 0-.53.11-.71.29L7 9.59l-2.29-2.3a1.003 1.003 0 00-1.42 1.42l3 3c.18.18.43.29.71.29s.53-.11.71-.29l5-5A1.003 1.003 0 0012 5z' fill='%23fff'/%3E%3C/svg%3E\")",
    content: '""',
  },
}));

export const CustomCheckbox = (props: CheckboxProps) => (
  <Checkbox disableRipple color={props.color ?? 'primary'} checkedIcon={<BpCheckedIcon />} icon={<BpIcon />} {...props} />
);

export const CustomRadio = (props: RadioProps) => <Radio disableRipple color={props.color ?? 'primary'} {...props} />;

/**
 * CustomSwitch — [measured] from 063 (Custom row) and 019 (notification rows).
 *   root 68×49 (MUI 12px root padding ⇒ track 44×25, radius 5)
 *   thumb 18×18, radius 6, inset 3px; travels 20px when checked
 *   checked:   thumb = <color>.main, track = <color>.main @ 14 % (#DBEAF9 on blue)
 *   unchecked: thumb = white + soft shadow, track = grey[100] (#F2F6FA)
 *   disabled:  MUI lightens the checked thumb (#9ED0F1) and fades the
 *              unchecked track to 12 % — both match the reference.
 * Accepts the normal Switch `color` prop, so every palette colour works.
 */
export const CustomSwitch = styled((props: SwitchProps) => <Switch disableRipple {...props} />)(({ theme, color }) => {
  const key = (!color || color === 'default' ? 'primary' : color) as 'primary';
  const main = (theme.palette[key] ?? theme.palette.primary).main;
  return {
    '&.MuiSwitch-root': { width: 68, height: 49 },
    '& .MuiButtonBase-root': { top: 6, left: 6 },
    '& .MuiSwitch-thumb': { width: 18, height: 18, borderRadius: 6, boxShadow: '0px 1px 3px rgba(17, 28, 45, 0.16)' },
    '& .MuiSwitch-track': { backgroundColor: theme.palette.grey[100], opacity: 1, borderRadius: 5 },
    '& .MuiSwitch-switchBase.Mui-checked': {
      '& .MuiSwitch-thumb': { boxShadow: 'none' },
      '& + .MuiSwitch-track': { backgroundColor: alpha(main, theme.palette.mode === 'dark' ? 0.25 : 0.14), opacity: 1 },
    },
  };
});
