/**
 * ============================================================================
 *  CUSTOMIZER  —  bottom-right gear button + "Settings" drawer
 * ============================================================================
 *  Reference options (screenshots 144-146), in the same order:
 *    Theme Option (Light / Dark) · Theme Direction (LTR / RTL) ·
 *    Theme Colors (6 swatches) · Layout Type (Vertical / Horizontal) ·
 *    Container Option (Boxed / Full) · Sidebar Type (Full / Collapse) ·
 *    Card With (Border / Shadow) · Theme Border Radius (slider 4–24)
 *  Added by this design system (marked "Extra"):
 *    More Colors (6 extra presets) · Custom Color (primary + secondary picker) ·
 *    Font Family · Font Size · Language · Image Specs overlay ·
 *    Reset to defaults · Copy settings as JSON (paste into DEFAULT_CUSTOMIZER)
 *
 *  [measured] FAB 56px primary circle, 25px from the right and 15px from the
 *  bottom, Tabler "settings" icon, dark "Settings" tooltip above it.
 *  Drawer 320px wide, header "Settings" 20px/600 + close, then a divider.
 *  Every change is applied instantly (theme is rebuilt) and persisted.
 * ----------------------------------------------------------------------------
 */
import { useState, type ChangeEvent } from 'react';
import {
  Box,
  Button,
  Chip,
  Divider,
  Drawer,
  Fab,
  IconButton,
  MenuItem,
  Select,
  Slider,
  Snackbar,
  Stack,
  Switch,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { IconSettings, IconX } from '@/icons';
import { DEFAULT_CUSTOMIZER, LAYOUT, type FontFamilyId, type LanguageCode } from '@/config/theme.config';
import { useCustomizer } from '@/context/CustomizerContext';
import { THEME_PRESETS } from '@/theme/tokens/presets';
import { FONT_FAMILIES } from '@/theme/tokens/typography';
import Scrollbar from '@/components/shared/Scrollbar';
import { LANGUAGES } from '../../vertical/header/data';
import { ColorSwatch, OptionCard, OptionRow, Section } from './CustomizerParts';

const ExtraChip = () => <Chip label="Extra" size="small" color="primary" variant="outlined" sx={{ height: 20, fontSize: '0.6875rem' }} />;

/** Native colour input styled as a swatch-sized field. */
const ColorInput = ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => (
  <Stack direction="row" alignItems="center" spacing="12px" sx={{ flex: 1 }}>
    <Box
      component="input"
      type="color"
      value={value}
      aria-label={label}
      onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value.toUpperCase())}
      sx={{
        width: 40,
        height: 40,
        p: 0,
        border: 0,
        borderRadius: '50%',
        overflow: 'hidden',
        cursor: 'pointer',
        bgcolor: 'transparent',
        '&::-webkit-color-swatch-wrapper': { p: 0 },
        '&::-webkit-color-swatch': { border: 0, borderRadius: '50%' },
        '&::-moz-color-swatch': { border: 0, borderRadius: '50%' },
      }}
    />
    <Box>
      <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>{label}</Typography>
      <Typography sx={{ fontSize: '0.875rem', fontWeight: 600, fontFamily: 'monospace' }}>{value}</Typography>
    </Box>
  </Stack>
);

const Customizer = () => {
  const { state, set, patch, reset } = useCustomizer();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const original = THEME_PRESETS.filter((p) => p.original);
  const extra = THEME_PRESETS.filter((p) => !p.original);
  const anchor = state.direction === 'rtl' ? 'left' : 'right';

  const copySettings = async () => {
    const { isMobileSidebarOpen: _m, isSidebarHover: _h, ...persistable } = state;
    void _m;
    void _h;
    try {
      await navigator.clipboard.writeText(JSON.stringify(persistable, null, 2));
      setCopied(true);
    } catch {
      /* clipboard blocked — ignore */
    }
  };

  return (
    <>
      {/* ── Floating gear button ─────────────────────────────────────── */}
      <Tooltip title="Settings" placement="top">
        <Fab
          color="primary"
          aria-label="open settings"
          onClick={() => setOpen(true)}
          sx={(t) => ({
            position: 'fixed',
            right: 25,
            bottom: 15,
            width: 56,
            height: 56,
            zIndex: t.zIndex.speedDial,
            boxShadow: `0 6px 16px ${alpha(t.palette.primary.main, 0.35)}`,
            '& svg': { transition: 'transform .6s ease' },
            '&:hover svg': { transform: 'rotate(90deg)' },
          })}
        >
          <IconSettings size={22} stroke={1.6} />
        </Fab>
      </Tooltip>

      {/* ── Settings drawer ──────────────────────────────────────────── */}
      <Drawer
        anchor={anchor}
        open={open}
        onClose={() => setOpen(false)}
        slotProps={{ paper: { sx: { width: LAYOUT.customizerWidth, border: 0 } } }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ height: 65, px: '16px', flexShrink: 0 }}>
          <Typography component="h2" sx={{ fontSize: '1.25rem', fontWeight: 600 }}>
            Settings
          </Typography>
          <IconButton aria-label="close settings" onClick={() => setOpen(false)} sx={{ color: 'text.primary' }}>
            <IconX size={18} />
          </IconButton>
        </Stack>
        <Divider />
        <Scrollbar sx={{ height: 'calc(100vh - 66px)' }}>
          {/* 1. Theme Option */}
          <Section title="Theme Option">
            <OptionRow>
              <OptionCard label="Light" icon="solar:sun-2-bold-duotone" active={state.mode === 'light'} onClick={() => set('mode', 'light')} />
              <OptionCard label="Dark" icon="solar:moon-bold-duotone" active={state.mode === 'dark'} onClick={() => set('mode', 'dark')} />
            </OptionRow>
          </Section>

          {/* 2. Theme Direction */}
          <Section title="Theme Direction">
            <OptionRow>
              <OptionCard label="LTR" icon="solar:align-left-line-duotone" active={state.direction === 'ltr'} onClick={() => set('direction', 'ltr')} />
              <OptionCard label="RTL" icon="solar:align-right-line-duotone" active={state.direction === 'rtl'} onClick={() => set('direction', 'rtl')} />
            </OptionRow>
          </Section>

          {/* 3. Theme Colors (original six) */}
          <Section title="Theme Colors">
            <OptionRow columns={3}>
              {original.map((p) => (
                <ColorSwatch key={p.id} color={p.light.primary.main} label={p.label} active={state.activeTheme === p.id} onClick={() => set('activeTheme', p.id)} />
              ))}
            </OptionRow>
          </Section>

          {/* 3b. Extra presets */}
          <Section title="More Colors" hint={<ExtraChip />}>
            <OptionRow columns={3}>
              {extra.map((p) => (
                <ColorSwatch
                  key={p.id}
                  color={(state.mode === 'dark' ? p.dark : p.light).primary.main}
                  label={p.label}
                  active={state.activeTheme === p.id}
                  onClick={() => set('activeTheme', p.id)}
                />
              ))}
            </OptionRow>
          </Section>

          {/* 3c. Custom colour picker */}
          <Section
            title="Custom Color"
            hint={
              state.activeTheme === 'CUSTOM_THEME' ? (
                <Chip label="Active" size="small" color="primary" sx={{ height: 20, fontSize: '0.6875rem' }} />
              ) : (
                <ExtraChip />
              )
            }
          >
            <Stack direction="row" spacing="12px" sx={{ mb: '14px' }}>
              <ColorInput label="Primary" value={state.customPrimary} onChange={(v) => patch({ customPrimary: v, activeTheme: 'CUSTOM_THEME' })} />
              <ColorInput label="Secondary" value={state.customSecondary} onChange={(v) => patch({ customSecondary: v, activeTheme: 'CUSTOM_THEME' })} />
            </Stack>
            <Button size="small" variant={state.activeTheme === 'CUSTOM_THEME' ? 'contained' : 'outlined'} onClick={() => set('activeTheme', 'CUSTOM_THEME')} fullWidth>
              Use custom colours
            </Button>
          </Section>

          {/* 4. Layout Type */}
          <Section title="Layout Type">
            <OptionRow>
              <OptionCard label="Vertical" icon="solar:align-horizontal-spacing-line-duotone" active={state.layout === 'vertical'} onClick={() => set('layout', 'vertical')} />
              <OptionCard label="Horizontal" icon="solar:align-vertical-spacing-line-duotone" active={state.layout === 'horizontal'} onClick={() => set('layout', 'horizontal')} />
            </OptionRow>
          </Section>

          {/* 5. Container Option */}
          <Section title="Container Option">
            <OptionRow>
              <OptionCard label="Boxed" icon="solar:documents-minimalistic-line-duotone" active={state.isBoxed} onClick={() => set('isBoxed', true)} />
              <OptionCard label="Full" icon="solar:document-text-line-duotone" active={!state.isBoxed} onClick={() => set('isBoxed', false)} />
            </OptionRow>
          </Section>

          {/* 6. Sidebar Type (vertical layout only) */}
          {state.layout === 'vertical' && (
            <Section title="Sidebar Type">
              <OptionRow>
                <OptionCard label="Full" icon="solar:panel-right-linear" active={state.sidebarType === 'full'} onClick={() => set('sidebarType', 'full')} />
                <OptionCard label="Collapse" icon="solar:panel-text-right-linear" active={state.sidebarType === 'mini'} onClick={() => set('sidebarType', 'mini')} />
              </OptionRow>
            </Section>
          )}

          {/* 7. Card With */}
          <Section title="Card With">
            <OptionRow>
              <OptionCard label="Border" icon="solar:full-screen-line-duotone" active={state.cardStyle === 'border'} onClick={() => set('cardStyle', 'border')} />
              <OptionCard label="Shadow" icon="solar:full-screen-square-line-duotone" active={state.cardStyle === 'shadow'} onClick={() => set('cardStyle', 'shadow')} />
            </OptionRow>
          </Section>

          {/* 8. Theme Border Radius */}
          <Section title="Theme Border Radius" hint={<Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>{state.borderRadius}px</Typography>}>
            <Slider
              size="small"
              min={4}
              max={24}
              step={1}
              value={state.borderRadius}
              onChange={(_, v) => set('borderRadius', v as number)}
              aria-label="Theme border radius"
              valueLabelDisplay="auto"
            />
          </Section>

          <Divider sx={{ mx: '24px', mt: 1 }}>
            <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Design-system extras
            </Typography>
          </Divider>

          {/* 9. Font family */}
          <Section title="Font Family" hint={<ExtraChip />}>
            <Select
              fullWidth
              size="small"
              value={state.fontFamily}
              onChange={(e) => set('fontFamily', e.target.value as FontFamilyId)}
              inputProps={{ 'aria-label': 'Font family' }}
            >
              {(Object.keys(FONT_FAMILIES) as FontFamilyId[]).map((id) => (
                <MenuItem key={id} value={id} sx={{ fontFamily: FONT_FAMILIES[id].stack }}>
                  {FONT_FAMILIES[id].label}
                </MenuItem>
              ))}
            </Select>
          </Section>

          {/* 10. Font size */}
          <Section title="Font Size" hint={<Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>{Math.round(state.fontScale * 100)}%</Typography>}>
            <Slider
              size="small"
              min={0.875}
              max={1.125}
              step={0.025}
              marks={[{ value: 1 }]}
              value={state.fontScale}
              onChange={(_, v) => set('fontScale', v as number)}
              aria-label="Font size"
            />
          </Section>

          {/* 11. Language */}
          <Section title="Language" hint={<ExtraChip />}>
            <Select
              fullWidth
              size="small"
              value={state.language}
              onChange={(e) => set('language', e.target.value as LanguageCode)}
              inputProps={{ 'aria-label': 'Language' }}
            >
              {LANGUAGES.map((l) => (
                <MenuItem key={l.code} value={l.code}>
                  {l.label}
                </MenuItem>
              ))}
            </Select>
          </Section>

          {/* 12. Image specs overlay */}
          <Section title="Image Specs" hint={<Switch checked={state.showImageSpecs} onChange={(e) => set('showImageSpecs', e.target.checked)} inputProps={{ 'aria-label': 'Show image specs' }} />}>
            <Typography sx={{ fontSize: '0.8125rem', color: 'text.secondary' }}>
              Shows the slot id and export size on every empty image placeholder. Hover a placeholder for the full specification.
            </Typography>
          </Section>

          {/* 13. Actions */}
          <Stack direction="row" spacing="12px" sx={{ px: '24px', pb: '32px', pt: '8px' }}>
            <Button fullWidth variant="outlined" color="error" onClick={reset} disabled={JSON.stringify(state) === JSON.stringify(DEFAULT_CUSTOMIZER)}>
              Reset
            </Button>
            <Button fullWidth variant="contained" onClick={copySettings}>
              Copy JSON
            </Button>
          </Stack>
        </Scrollbar>
      </Drawer>

      <Snackbar
        open={copied}
        autoHideDuration={2500}
        onClose={() => setCopied(false)}
        message="Settings copied — paste them into DEFAULT_CUSTOMIZER (src/config/theme.config.ts)"
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      />
    </>
  );
};

export default Customizer;
