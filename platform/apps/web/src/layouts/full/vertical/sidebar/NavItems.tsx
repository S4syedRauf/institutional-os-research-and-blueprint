/**
 * ============================================================================
 *  SIDEBAR NAV PRIMITIVES  —  NavGroup (caption), NavItem (link), NavCollapse
 * ============================================================================
 *  [measured] reference geometry (1920px captures, 002/006/097):
 *    • caption   : 12px / 600 uppercase, colour tokens.navCaption, margin 30px top
 *                  10px bottom (first caption 26px top), line-height 26px, left inset 30px
 *    • item pill : 50px tall, 2px gap, starts flush with the sidebar's left edge
 *                  and stops 24px before its right edge; right side fully rounded
 *    • icon      : 24px Solar icon, 30px from the sidebar edge
 *    • label     : 14px / 400, starts 73px from the sidebar edge
 *    • child     : 6px dot at 50px, label at 82px; active child = 600 weight +
 *                  dark dot (no pill)
 *    • badge     : 22px round chip (Contacts "2" grey, Chip "9" error) or an
 *                  outlined pill ("outline")
 *  Colours come from the theme palette, so presets + dark mode just work.
 * ----------------------------------------------------------------------------
 */
import { useEffect, useRef, useState } from 'react';
import { Box, Chip, Collapse, List, ListItemButton, Typography } from '@mui/material';
import { alpha, useTheme, type Theme } from '@mui/material/styles';
import { NavLink, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { IconChevronDown, IconDots, SolarIcon } from '@/icons';
import { isItemActive, type NavColor, type NavItemDef } from './MenuItems';

/** px helpers — keep every magic number in one place. */
export const NAV = {
  itemHeight: 50,
  itemGap: 2,
  rightInset: 24,
  iconInset: 30,
  iconSize: 24,
  labelInset: 73,
  childDotInset: 50,
  childLabelInset: 82,
  /** Additional indent per nesting level below level 2 (Menu Level demo). */
  levelIndent: 14,
};

const accent = (theme: Theme, color: NavColor = 'primary') => theme.palette[color];

/* ── Caption ("HOME", "APPS" …) ─────────────────────────────────────────── */
export const NavGroup = ({ subheader, collapsed }: { subheader: string; collapsed: boolean }) => {
  const { t } = useTranslation();
  return (
  <Typography
    component="li"
    sx={{
      listStyle: 'none',
      mt: '30px', // [measured] 002: previous pill bottom → caption box top
      mb: '10px', // [measured] caption box bottom → first pill top
      '&:first-of-type': { mt: '26px' }, // first caption ("HOME") sits closer to the logo row
      lineHeight: '26px',
      fontSize: '0.75rem',
      fontWeight: 600,
      textTransform: 'uppercase',
      color: (t) => t.tokens.navCaption,
      pl: collapsed ? 0 : '30px',
      textAlign: collapsed ? 'center' : 'left',
      display: 'flex',
      justifyContent: collapsed ? 'center' : 'flex-start',
    }}
  >
    {collapsed ? <IconDots size={16} /> : t(subheader)}
  </Typography>
  );
};

/* ── Shared pill styles ─────────────────────────────────────────────────── */
const pillSx = (theme: Theme, item: NavItemDef, active: boolean, level: number, collapsed: boolean) => {
  const c = accent(theme, item.color);
  const mode = item.activeText ?? 'accent';
  const activeTextColor = mode === 'accent' ? c.main : theme.palette.text.primary;
  const activeIconColor = mode === 'neutral' ? theme.palette.text.primary : c.main;
  const isTop = level === 1;
  return {
    minHeight: NAV.itemHeight,
    mb: `${NAV.itemGap}px`,
    mr: collapsed ? '24px' : `${NAV.rightInset}px`,
    pl: collapsed ? 0 : isTop ? `${NAV.iconInset}px` : `${NAV.childDotInset + (level - 2) * NAV.levelIndent}px`,
    pr: '14px',
    justifyContent: collapsed ? 'center' : 'flex-start',
    borderRadius: `0 ${NAV.itemHeight / 2}px ${NAV.itemHeight / 2}px 0`,
    color: active && isTop ? activeTextColor : theme.palette.text.primary,
    backgroundColor: active && isTop ? c.light : 'transparent',
    transition: 'background-color .2s ease, color .2s ease',
    '& .nav-icon': { color: active && isTop ? activeIconColor : theme.palette.text.primary, transition: 'color .2s ease' },
    '&:hover': {
      backgroundColor: isTop ? c.light : 'transparent',
      color: isTop ? (mode === 'accent' ? c.main : theme.palette.text.primary) : theme.palette.text.primary,
      '& .nav-icon': { color: isTop ? (mode === 'neutral' ? theme.palette.text.primary : c.main) : undefined },
      '& .nav-dot': { backgroundColor: theme.palette.text.primary },
    },
    '&.Mui-disabled': { opacity: 0.5 },
  } as const;
};

/** Icon (level 1) or bullet dot (children). */
const ItemGlyph = ({ item, level, active }: { item: NavItemDef; level: number; active: boolean }) => {
  if (level === 1 && item.icon) {
    return (
      <Box className="nav-icon" sx={{ display: 'flex', width: NAV.iconSize, justifyContent: 'center', flexShrink: 0 }}>
        <SolarIcon icon={item.icon} size={NAV.iconSize} />
      </Box>
    );
  }
  return (
    <Box
      className="nav-dot"
      sx={{
        width: 6,
        height: 6,
        borderRadius: '50%',
        flexShrink: 0,
        mr: `${NAV.childLabelInset - NAV.childDotInset - 6}px`,
        backgroundColor: (t) => (active ? t.palette.text.primary : alpha(t.palette.text.secondary, 0.45)),
        transition: 'background-color .2s ease',
      }}
    />
  );
};

const ItemLabel = ({ item, level, active }: { item: NavItemDef; level: number; active: boolean }) => {
  const { t } = useTranslation();
  return (
  <Box sx={{ flexGrow: 1, minWidth: 0, ml: level === 1 ? `${NAV.labelInset - NAV.iconInset - NAV.iconSize}px` : 0 }}>
    <Typography noWrap sx={{ fontSize: '0.875rem', fontWeight: level > 1 && active ? 600 : 400, color: 'inherit', lineHeight: 1.3 }}>
      {t(item.title)}
    </Typography>
    {item.subtitle && (
      <Typography noWrap sx={{ fontSize: '0.75rem', color: 'inherit', opacity: 0.85, lineHeight: 1.4 }}>
        {item.subtitle}
      </Typography>
    )}
  </Box>
  );
};

const ItemChip = ({ item }: { item: NavItemDef }) =>
  item.chip ? (
    <Chip
      size="small"
      label={item.chip}
      color={item.chipColor ?? 'primary'}
      variant={item.variant === 'outlined' ? 'outlined' : 'filled'}
      sx={{
        height: 22,
        minWidth: 22,
        borderRadius: 11,
        fontSize: '0.75rem',
        fontWeight: 600,
        '& .MuiChip-label': { px: item.chip.length > 2 ? '8px' : 0 },
      }}
    />
  ) : null;

/* ── NavItem (leaf link) ────────────────────────────────────────────────── */
export interface NavItemProps {
  item: NavItemDef;
  level: number;
  collapsed: boolean;
  onNavigate?: () => void;
}

export const NavItem = ({ item, level, collapsed, onNavigate }: NavItemProps) => {
  const theme = useTheme();
  const { pathname } = useLocation();
  const active = isItemActive(item, pathname);
  const ref = useRef<HTMLDivElement>(null);
  /*
   * Keep the current page visible: when this item becomes active (direct
   * load or navigation) and it lies outside the sidebar's scroll viewport,
   * scroll the SimpleBar wrapper so the item sits ~40 % from the top — the
   * position seen in the reference captures (e.g. 019, "Account Setting").
   * Waits for the parent Collapse animation (~300 ms) before measuring.
   */
  useEffect(() => {
    if (!active || collapsed) return;
    const timer = window.setTimeout(() => {
      const el = ref.current;
      const scroller = el?.closest('.simplebar-content-wrapper') as HTMLElement | null;
      if (!el || !scroller) return;
      const box = scroller.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      if (r.top >= box.top && r.bottom <= box.bottom) return;
      scroller.scrollTo({ top: scroller.scrollTop + (r.top - box.top) - box.height * 0.4, behavior: 'smooth' });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [active, collapsed, pathname]);
  const linkProps = item.external
    ? { component: 'a' as const, href: item.href, target: '_blank', rel: 'noopener noreferrer' }
    : { component: NavLink, to: item.href ?? '#' };

  return (
    <Box component="li" sx={{ listStyle: 'none' }}>
      <ListItemButton
        {...linkProps}
        ref={ref}
        disabled={item.disabled}
        onClick={onNavigate}
        aria-current={active ? 'page' : undefined}
        sx={pillSx(theme, item, active, level, collapsed)}
      >
        <ItemGlyph item={item} level={level} active={active} />
        {!collapsed && (
          <>
            <ItemLabel item={item} level={level} active={active} />
            <ItemChip item={item} />
          </>
        )}
      </ListItemButton>
    </Box>
  );
};

/* ── NavCollapse (parent with children) ─────────────────────────────────── */
export const NavCollapse = ({ item, level, collapsed, onNavigate }: NavItemProps) => {
  const theme = useTheme();
  const { pathname } = useLocation();
  const active = isItemActive(item, pathname);
  const [open, setOpen] = useState(active);

  /* Auto-open the group that contains the current page. */
  useEffect(() => {
    if (active) setOpen(true);
  }, [active]);

  return (
    <Box component="li" sx={{ listStyle: 'none' }}>
      <ListItemButton
        onClick={() => setOpen((o) => !o)}
        disabled={item.disabled}
        aria-expanded={open}
        sx={pillSx(theme, item, level === 1 && (active || open), level, collapsed)}
      >
        <ItemGlyph item={item} level={level} active={active} />
        {!collapsed && (
          <>
            <ItemLabel item={item} level={level} active={false} />
            <IconChevronDown
              size={17}
              stroke={1.8}
              style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .25s ease', flexShrink: 0 }}
            />
          </>
        )}
      </ListItemButton>
      <Collapse in={open && !collapsed} timeout="auto" unmountOnExit>
        <List component="ul" disablePadding>
          {item.children?.map((child) =>
            child.children ? (
              <NavCollapse key={child.id} item={child} level={level + 1} collapsed={collapsed} onNavigate={onNavigate} />
            ) : (
              <NavItem key={child.id} item={child} level={level + 1} collapsed={collapsed} onNavigate={onNavigate} />
            ),
          )}
        </List>
      </Collapse>
    </Box>
  );
};
