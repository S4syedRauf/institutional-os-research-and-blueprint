/**
 * ============================================================================
 *  THEME & LAYOUT CONFIGURATION  —  the single place to rebrand the UI system
 * ============================================================================
 *
 *  Everything a user can change in the Settings (gear) drawer has its DEFAULT
 *  value here. Changing a value in this file changes the first-load experience
 *  for every page. Users can still override it live with the customizer; their
 *  choice is persisted in localStorage under `STORAGE_KEY`.
 *
 *  Values measured from the reference screenshots are marked with  [measured].
 *  Values you are encouraged to tweak are marked with              [brand].
 * ----------------------------------------------------------------------------
 */

/** Ids of the colour presets declared in `src/theme/tokens/presets.ts`. */
export type ThemePresetId =
  | 'BLUE_THEME'
  | 'AQUA_THEME'
  | 'PURPLE_THEME'
  | 'GREEN_THEME'
  | 'CYAN_THEME'
  | 'ORANGE_THEME'
  // Extra presets added on top of the six original Spike colours.
  | 'INDIGO_THEME'
  | 'ROSE_THEME'
  | 'EMERALD_THEME'
  | 'AMBER_THEME'
  | 'SLATE_THEME'
  | 'CRIMSON_THEME'
  // A fully custom colour chosen with the colour picker in the customizer.
  | 'CUSTOM_THEME';

export type ThemeMode = 'light' | 'dark';
export type ThemeDirection = 'ltr' | 'rtl';
export type LayoutType = 'vertical' | 'horizontal';
export type SidebarType = 'full' | 'mini';
export type CardStyle = 'shadow' | 'border';
export type FontFamilyId = 'plus-jakarta' | 'inter' | 'system';
export type LanguageCode = 'en' | 'zh' | 'fr' | 'ar';

/** Shape of the persisted customizer state. */
export interface CustomizerState {
  mode: ThemeMode;
  direction: ThemeDirection;
  activeTheme: ThemePresetId;
  /** Primary colour used when `activeTheme === 'CUSTOM_THEME'`. */
  customPrimary: string;
  /** Secondary colour used when `activeTheme === 'CUSTOM_THEME'`. */
  customSecondary: string;
  layout: LayoutType;
  /** `true` = Boxed (max-width container), `false` = Full width. */
  isBoxed: boolean;
  sidebarType: SidebarType;
  /** Desktop: temporarily expands the mini sidebar while hovered. */
  isSidebarHover: boolean;
  /** Mobile: sidebar drawer open state. */
  isMobileSidebarOpen: boolean;
  cardStyle: CardStyle;
  /** Global border radius in px applied to cards, inputs, buttons … */
  borderRadius: number;
  fontFamily: FontFamilyId;
  /** Root font-size multiplier (1 = 100 %). */
  fontScale: number;
  language: LanguageCode;
  /** Shows the specification label on empty image slots (see ImageSlot). */
  showImageSpecs: boolean;
}

/** Key used to persist the customizer in localStorage. Bump to reset users. */
export const STORAGE_KEY = 'institution-os:customizer:v1';

/** First-load defaults. */
export const DEFAULT_CUSTOMIZER: CustomizerState = {
  mode: 'light', //                [brand] 'light' | 'dark'
  direction: 'ltr', //             [brand] 'ltr' | 'rtl'
  activeTheme: 'BLUE_THEME', //    [measured] #0085DB is the default primary
  customPrimary: '#0085DB', //     [brand] used by the colour picker preset
  customSecondary: '#707A82', //   [brand] neutral grey like the original
  layout: 'vertical', //           [measured] vertical sidebar layout
  isBoxed: true, //                [measured] dashboard screenshots are boxed
  sidebarType: 'full', //          [measured] 270px sidebar
  isSidebarHover: false,
  isMobileSidebarOpen: false,
  cardStyle: 'shadow', //          [measured] cards use a soft blue-grey shadow
  borderRadius: 18, //             [measured] slider default ~70 % of 4–24 range
  fontFamily: 'plus-jakarta', //   [measured] Plus Jakarta Sans
  fontScale: 1,
  language: 'en',
  showImageSpecs: false,
};

/**
 * Layout constants (pixels). [measured] from the 1920 px reference captures.
 * Change these to resize the shell globally.
 */
export const LAYOUT = {
  /** Full sidebar width (white floating card). */
  sidebarWidth: 270,
  /** Collapsed / mini sidebar width. */
  miniSidebarWidth: 87,
  /** Gap between the browser edge and the floating sidebar / header. */
  outerGap: 20,
  /** Header (top bar) height. */
  headerHeight: 70,
  /** Height of one sidebar navigation pill. */
  navItemHeight: 50,
  /** Boxed container max width (MUI `lg`). */
  boxedMaxWidth: 1200,
  /** Inner horizontal padding of the page container. */
  containerPadding: 24,
  /** Width of the Settings (customizer) drawer. */
  customizerWidth: 320,
  /** Horizontal layout: height of the top navigation bar. */
  horizontalNavHeight: 64,
  /** Breakpoint (px) where the sidebar becomes a temporary drawer. */
  mobileBreakpoint: 1200,
} as const;

/** Brand identity shown in the sidebar, header and auth pages. */
export const BRAND = {
  name: 'Institution OS', //       [brand] codename until the naming gate (blueprint v3 §2)
  shortName: 'Institution OS',
  supportEmail: 'support@institution-os.example',
  /** Current signed-in user shown in header and sidebar profile. */
  user: {
    firstName: 'Asha',
    fullName: 'Asha Rao',
    role: 'Group Admin',
    email: 'asha.rao@sunrise.example',
    /** Image slot id — see src/assets/imageRegistry.ts */
    avatarSlot: 'shell.user.avatar',
  },
} as const;
