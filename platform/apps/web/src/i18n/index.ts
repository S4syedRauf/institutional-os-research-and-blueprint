/**
 * ============================================================================
 *  i18n  —  header language switcher (English / 中国人 / français / عربي)
 * ============================================================================
 *  Keys ARE the English strings ("Dashboard 1", "Try to searching" …), so a
 *  missing translation simply falls back to English. Add a language:
 *    1. create src/i18n/locales/<code>.ts (copy fr.ts)
 *    2. register it in `resources` below
 *    3. add it to LanguageCode in src/config/theme.config.ts and to
 *       LANGUAGES in src/layouts/full/vertical/header/data.ts (+ a flag image)
 *  Usage in components:  const { t } = useTranslation();  t('Dashboard 1')
 *  Text direction is NOT tied to the language — use the customizer RTL toggle.
 * ----------------------------------------------------------------------------
 */
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en';
import zh from './locales/zh';
import fr from './locales/fr';
import ar from './locales/ar';
import { DEFAULT_CUSTOMIZER } from '@/config/theme.config';

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    zh: { translation: zh },
    fr: { translation: fr },
    ar: { translation: ar },
  },
  lng: DEFAULT_CUSTOMIZER.language,
  fallbackLng: 'en',
  /* Keys contain spaces, dots and "&" — disable nesting separators. */
  keySeparator: false,
  nsSeparator: false,
  interpolation: { escapeValue: false },
  returnNull: false,
});

export default i18n;
