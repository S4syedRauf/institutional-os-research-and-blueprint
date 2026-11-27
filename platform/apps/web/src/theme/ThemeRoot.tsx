/**
 * ThemeRoot
 * ---------
 * Wraps the app with:
 *   • MUI ThemeProvider (theme rebuilt from customizer state)
 *   • Emotion cache — switches to an RTL-aware cache when direction = 'rtl'
 *   • CssBaseline (global resets + body colours)
 *   • LocalizationProvider for MUI X date & time pickers (Day.js)
 */
import { useMemo, type ReactNode } from 'react';
import { CacheProvider } from '@emotion/react';
import createCache from '@emotion/cache';
import { prefixer } from 'stylis';
import rtlPlugin from 'stylis-plugin-rtl';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { useCustomizer } from '@/context/CustomizerContext';
import { createAppTheme } from './createAppTheme';

const ltrCache = createCache({ key: 'mui' });
const rtlCache = createCache({ key: 'muirtl', stylisPlugins: [prefixer, rtlPlugin] });

export const ThemeRoot = ({ children }: { children: ReactNode }) => {
  const { state } = useCustomizer();
  const theme = useMemo(() => createAppTheme(state), [state]);

  return (
    <CacheProvider value={state.direction === 'rtl' ? rtlCache : ltrCache}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <LocalizationProvider dateAdapter={AdapterDayjs}>{children}</LocalizationProvider>
      </ThemeProvider>
    </CacheProvider>
  );
};
