/**
 * MUI module augmentation
 * -----------------------
 * Adds the design-system specific tokens to the MUI theme type so that
 * `theme.tokens.*` and `theme.palette.background.dark` are fully typed.
 */
import '@mui/material/styles';
import type { CardStyle, LayoutType, SidebarType } from '@/config/theme.config';

declare module '@mui/material/styles' {
  interface TypeBackground {
    dark: string;
  }
  interface Theme {
    tokens: DesignTokens;
  }
  interface ThemeOptions {
    tokens?: DesignTokens;
  }
}

export interface DesignTokens {
  /** Global radius selected in the customizer (px). */
  radius: number;
  cardStyle: CardStyle;
  layout: LayoutType;
  sidebarType: SidebarType;
  isBoxed: boolean;
  shadows: {
    card: string;
    dropdown: string;
    fab: string;
    customizerOption: string;
  };
  /** Hover tint for rows and menu items. */
  hover: string;
  /** Sidebar caption colour (HOME, APPS …). */
  navCaption: string;
  /** Border colour used when cardStyle === 'border'. */
  cardBorder: string;
}
