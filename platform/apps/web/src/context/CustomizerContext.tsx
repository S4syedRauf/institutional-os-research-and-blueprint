/**
 * ============================================================================
 *  CUSTOMIZER CONTEXT  —  live theme & layout settings
 * ============================================================================
 *  Holds the Settings drawer state, persists it to localStorage, and exposes
 *  typed setters. Every component can read or change the look of the app:
 *
 *    const { state, set, toggleMode } = useCustomizer();
 *    set('borderRadius', 12);
 *    set('activeTheme', 'PURPLE_THEME');
 *
 *  Side effects handled here:
 *    • <html dir="rtl|ltr"> and <html lang> are kept in sync
 *    • state is debounced into localStorage (survives reloads)
 * ----------------------------------------------------------------------------
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_CUSTOMIZER, STORAGE_KEY, type CustomizerState } from '@/config/theme.config';

interface CustomizerContextValue {
  state: CustomizerState;
  /** Update a single setting. */
  set: <K extends keyof CustomizerState>(key: K, value: CustomizerState[K]) => void;
  /** Update several settings at once. */
  patch: (partial: Partial<CustomizerState>) => void;
  toggleMode: () => void;
  /** Desktop: switch full ⇄ mini sidebar (header hamburger). */
  toggleSidebar: () => void;
  /** Mobile: open/close the drawer sidebar. */
  toggleMobileSidebar: () => void;
  /** Restore `DEFAULT_CUSTOMIZER`. */
  reset: () => void;
}

const CustomizerContext = createContext<CustomizerContextValue | null>(null);

/** Keys that should never be persisted (transient UI state). */
const TRANSIENT_KEYS: (keyof CustomizerState)[] = ['isMobileSidebarOpen', 'isSidebarHover'];

const loadInitialState = (): CustomizerState => {
  try {
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null;
    if (!raw) return DEFAULT_CUSTOMIZER;
    return { ...DEFAULT_CUSTOMIZER, ...(JSON.parse(raw) as Partial<CustomizerState>), isMobileSidebarOpen: false };
  } catch {
    return DEFAULT_CUSTOMIZER;
  }
};

export const CustomizerProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<CustomizerState>(loadInitialState);

  /* Persist (debounced) */
  useEffect(() => {
    const id = window.setTimeout(() => {
      const toSave: Partial<CustomizerState> = { ...state };
      TRANSIENT_KEYS.forEach((k) => delete toSave[k]);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    }, 150);
    return () => window.clearTimeout(id);
  }, [state]);

  /* Keep <html dir> and <html lang> in sync for RTL + accessibility */
  useEffect(() => {
    document.documentElement.setAttribute('dir', state.direction);
    document.documentElement.setAttribute('lang', state.language);
  }, [state.direction, state.language]);

  const set = useCallback(<K extends keyof CustomizerState>(key: K, value: CustomizerState[K]) => {
    setState((prev) => ({ ...prev, [key]: value }));
  }, []);
  const patch = useCallback((partial: Partial<CustomizerState>) => setState((prev) => ({ ...prev, ...partial })), []);
  const toggleMode = useCallback(
    () => setState((prev) => ({ ...prev, mode: prev.mode === 'light' ? 'dark' : 'light' })),
    [],
  );
  const toggleSidebar = useCallback(
    () => setState((prev) => ({ ...prev, sidebarType: prev.sidebarType === 'full' ? 'mini' : 'full' })),
    [],
  );
  const toggleMobileSidebar = useCallback(
    () => setState((prev) => ({ ...prev, isMobileSidebarOpen: !prev.isMobileSidebarOpen })),
    [],
  );
  const reset = useCallback(() => setState(DEFAULT_CUSTOMIZER), []);

  const value = useMemo(
    () => ({ state, set, patch, toggleMode, toggleSidebar, toggleMobileSidebar, reset }),
    [state, set, patch, toggleMode, toggleSidebar, toggleMobileSidebar, reset],
  );

  return <CustomizerContext.Provider value={value}>{children}</CustomizerContext.Provider>;
};

export const useCustomizer = (): CustomizerContextValue => {
  const ctx = useContext(CustomizerContext);
  if (!ctx) throw new Error('useCustomizer must be used inside <CustomizerProvider>');
  return ctx;
};
