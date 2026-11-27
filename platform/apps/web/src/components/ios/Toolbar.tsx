/**
 * SearchField / FilterSelect — table toolbar controls.
 * ----------------------------------------------------------------------------
 * Spike source: TableVisuals filter row (TextField size small + IconSearch
 * start adornment) and components/forms/theme-elements CustomTextField /
 * CustomSelect (so they inherit the Spike form styling and dark mode).
 * Both use the default (44px) Spike field height so the toolbar row aligns.
 * Customise: widths via `sx`.
 */
import { InputAdornment, MenuItem, type SxProps, type Theme } from '@mui/material';
import { CustomSelect, CustomTextField } from '@/components/forms/theme-elements';
import { IconChevronDown, IconSearch } from '@/icons';

export const SearchField = ({ value, onChange, placeholder = 'Search…', label, sx }: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Accessible name (defaults to the placeholder). */
  label?: string;
  sx?: SxProps<Theme>;
}) => (
  <CustomTextField
    value={value}
    placeholder={placeholder}
    onChange={(e) => onChange(e.target.value)}
    sx={{ width: { xs: '100%', sm: 280 }, ...sx }}
    slotProps={{
      htmlInput: { 'aria-label': label ?? placeholder },
      input: { startAdornment: <InputAdornment position="start"><IconSearch size={16} /></InputAdornment> },
    }}
  />
);

export interface FilterOption {
  value: string;
  label: string;
}

export const FilterSelect = ({ value, onChange, options, label, sx }: {
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
  label: string;
  sx?: SxProps<Theme>;
}) => (
  <CustomSelect
    value={value}
    onChange={(e) => onChange(String(e.target.value))}
    IconComponent={IconChevronDown}
    inputProps={{ 'aria-label': label }}
    sx={{ minWidth: 180, ...sx }}
  >
    {options.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
  </CustomSelect>
);
