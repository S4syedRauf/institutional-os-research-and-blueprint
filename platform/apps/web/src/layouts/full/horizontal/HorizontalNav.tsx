/**
 * ============================================================================
 *  HORIZONTAL NAV  —  Settings → Layout Type → "Horizontal"
 * ============================================================================
 *  Built from the SAME MenuItems.ts as the vertical sidebar: every caption
 *  ("Home", "Apps", "Pages" …) becomes a top-level button; hovering opens a
 *  dropdown with that section's items. Nested groups open as fly-out
 *  sub-menus. The active section is tinted with the primary colour.
 *  Geometry: 64px bar (LAYOUT.horizontalNavHeight), card style like the header.
 * ----------------------------------------------------------------------------
 */
import { useMemo, useRef, useState } from 'react';
import { Box, ButtonBase, Paper, Popper, Typography, Grow } from '@mui/material';
import { Link, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { IconChevronDown, IconChevronRight, SolarIcon } from '@/icons';
import { LAYOUT } from '@/config/theme.config';
import MenuItems, { isCaption, isItemActive, type NavItemDef } from '../vertical/sidebar/MenuItems';

interface Section {
  id: string;
  title: string;
  items: NavItemDef[];
}

/** Group MenuItems by caption. */
const useSections = (): Section[] =>
  useMemo(() => {
    const out: Section[] = [];
    MenuItems.forEach((e) => {
      if (isCaption(e)) out.push({ id: e.id, title: e.subheader, items: [] });
      else out[out.length - 1]?.items.push(e);
    });
    return out;
  }, []);

/* One row inside a dropdown (recursive for nested children). */
const DropdownItem = ({ item }: { item: NavItemDef }) => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const active = isItemActive(item, pathname);
  const hasChildren = !!item.children?.length;
  const linkProps = hasChildren
    ? {}
    : item.external
      ? { component: 'a' as const, href: item.href, target: '_blank', rel: 'noopener noreferrer' }
      : { component: Link, to: item.href ?? '#' };

  return (
    <Box ref={ref} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <ButtonBase
        {...linkProps}
        disabled={item.disabled}
        sx={{
          width: '100%',
          justifyContent: 'flex-start',
          gap: '12px',
          px: '16px',
          height: 42,
          borderRadius: '8px',
          color: active ? 'primary.main' : 'text.primary',
          bgcolor: active ? 'primary.light' : 'transparent',
          '&:hover': { bgcolor: 'primary.light', color: 'primary.main' },
          '&.Mui-disabled': { opacity: 0.5 },
        }}
      >
        {item.icon ? (
          <SolarIcon icon={item.icon} size={20} />
        ) : (
          <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'currentColor', opacity: 0.6, mx: '7px' }} />
        )}
        <Typography sx={{ fontSize: '0.875rem', flexGrow: 1, textAlign: 'start', color: 'inherit' }} noWrap>
          {t(item.title)}
        </Typography>
        {hasChildren && <IconChevronRight size={15} />}
      </ButtonBase>
      {hasChildren && (
        <Popper open={open} anchorEl={ref.current} placement="right-start" transition sx={{ zIndex: 1300 }}>
          {({ TransitionProps }) => (
            <Grow {...TransitionProps} timeout={180}>
              <Paper sx={(th) => ({ p: '8px', minWidth: 220, boxShadow: th.tokens.shadows.dropdown, borderRadius: '12px' })}>
                {item.children!.map((c) => (
                  <DropdownItem key={c.id} item={c} />
                ))}
              </Paper>
            </Grow>
          )}
        </Popper>
      )}
    </Box>
  );
};

/* Top-level section button with hover dropdown. */
const SectionButton = ({ section }: { section: Section }) => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const active = section.items.some((i) => isItemActive(i, pathname));
  const icon = section.items[0]?.icon;

  return (
    <Box ref={ref} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)} sx={{ height: '100%', display: 'flex', alignItems: 'center' }}>
      <ButtonBase
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        sx={{
          gap: '8px',
          px: '14px',
          height: 40,
          borderRadius: 20,
          color: active ? 'primary.main' : 'text.primary',
          bgcolor: active ? 'primary.light' : 'transparent',
          '&:hover': { bgcolor: 'primary.light', color: 'primary.main' },
        }}
      >
        {icon && <SolarIcon icon={icon} size={20} />}
        <Typography sx={{ fontSize: '0.875rem', fontWeight: 500, color: 'inherit', whiteSpace: 'nowrap' }}>{t(section.title)}</Typography>
        <IconChevronDown size={15} />
      </ButtonBase>
      <Popper open={open} anchorEl={ref.current} placement="bottom-start" transition sx={{ zIndex: 1300 }}>
        {({ TransitionProps }) => (
          <Grow {...TransitionProps} timeout={180} style={{ transformOrigin: 'top left' }}>
            <Paper sx={(th) => ({ p: '8px', minWidth: 240, maxHeight: '70vh', overflowY: 'auto', boxShadow: th.tokens.shadows.dropdown, borderRadius: '12px' })}>
              {section.items.map((i) => (
                <DropdownItem key={i.id} item={i} />
              ))}
            </Paper>
          </Grow>
        )}
      </Popper>
    </Box>
  );
};

const HorizontalNav = () => {
  const sections = useSections();
  return (
    <Box
      component="nav"
      aria-label="Main navigation"
      sx={(t) => ({
        mt: '20px',
        height: LAYOUT.horizontalNavHeight,
        px: '12px',
        display: 'flex',
        alignItems: 'center',
        gap: '2px',
        overflowX: 'auto',
        bgcolor: 'background.paper',
        borderRadius: `${t.tokens.radius}px`,
        boxShadow: t.tokens.cardStyle === 'shadow' ? t.tokens.shadows.card : 'none',
        border: t.tokens.cardStyle === 'border' ? `1px solid ${t.palette.divider}` : '0 solid transparent',
      })}
    >
      {sections.map((s) => (
        <SectionButton key={s.id} section={s} />
      ))}
    </Box>
  );
};

export default HorizontalNav;
