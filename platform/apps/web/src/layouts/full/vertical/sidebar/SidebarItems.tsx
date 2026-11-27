/**
 * SidebarItems — renders MenuItems.ts as captions, links and collapsible groups.
 * `collapsed` = mini sidebar (87px): captions become "…" and labels hide.
 */
import { List } from '@mui/material';
import MenuItems, { isCaption, type MenuEntry } from './MenuItems';
import { NavCollapse, NavGroup, NavItem } from './NavItems';

export interface SidebarItemsProps {
  collapsed: boolean;
  /** Called after a link is clicked (closes the mobile drawer). */
  onNavigate?: () => void;
  items?: MenuEntry[];
}

const SidebarItems = ({ collapsed, onNavigate, items = MenuItems }: SidebarItemsProps) => (
  <List component="ul" disablePadding sx={{ pb: 2 }}>
    {items.map((entry) => {
      if (isCaption(entry)) return <NavGroup key={entry.id} subheader={entry.subheader} collapsed={collapsed} />;
      if (entry.children?.length)
        return <NavCollapse key={entry.id} item={entry} level={1} collapsed={collapsed} onNavigate={onNavigate} />;
      return <NavItem key={entry.id} item={entry} level={1} collapsed={collapsed} onNavigate={onNavigate} />;
    })}
  </List>
);

export default SidebarItems;
