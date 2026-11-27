/**
 * Language — flag button + language menu. [measured] 150: menu 200px wide,
 * rows 53px tall, 20px round flags, 24px left padding, 8px flag→label gap.
 * Selecting a language updates i18next and persists via the customizer.
 */
import { useEffect, useState } from 'react';
import { Box, MenuItem, Popover, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useCustomizer } from '@/context/CustomizerContext';
import ImageSlot from '@/components/shared/ImageSlot';
import { HeaderIconButton, dropdownProps } from './HeaderParts';
import { LANGUAGES } from './data';

const Language = () => {
  const { state, set } = useCustomizer();
  const { i18n } = useTranslation();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const current = LANGUAGES.find((l) => l.code === state.language) ?? LANGUAGES[0];

  /* Keep i18next in sync with the persisted customizer value. */
  useEffect(() => {
    if (i18n.language !== state.language) void i18n.changeLanguage(state.language);
  }, [i18n, state.language]);

  return (
    <>
      <HeaderIconButton aria-label="change language" aria-expanded={!!anchor} onClick={(e) => setAnchor(e.currentTarget)}>
        <ImageSlot id={current.flagSlot} width={20} height={20} shape="circle" compact />
      </HeaderIconButton>
      <Popover open={!!anchor} anchorEl={anchor} onClose={() => setAnchor(null)} {...dropdownProps(200)}>
        <Box sx={{ py: '8px' }}>
          {LANGUAGES.map((lang) => (
            <MenuItem
              key={lang.code}
              selected={lang.code === state.language}
              onClick={() => {
                set('language', lang.code);
                setAnchor(null);
              }}
              sx={{ height: 53 /* [measured] 150: 53px rows (MUI resets minHeight ≥ sm, so use height) */, px: '24px', gap: '8px', '&.Mui-selected': { bgcolor: 'transparent' }, '&:hover': { bgcolor: 'primary.light' } }}
            >
              <ImageSlot id={lang.flagSlot} width={20} height={20} shape="circle" compact />
              <Typography sx={{ fontSize: '0.875rem', color: 'text.primary' }}>{lang.label}</Typography>
            </MenuItem>
          ))}
        </Box>
      </Popover>
    </>
  );
};

export default Language;
