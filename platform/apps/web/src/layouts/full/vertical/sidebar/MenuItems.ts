/**
 * ============================================================================
 *  SIDEBAR MENU  —  single source of truth for vertical AND horizontal nav
 * ============================================================================
 *  Every entry below was read from the reference screenshots:
 *    • labels / order / badges        → sidebar captures 002, 006-010, 017, 020, 065, 084, 096-097, 108
 *    • icons                          → identified with scripts/dev/icon_match.py (Solar icon set)
 *    • `color` (active pill tint)     → sampled pixel colours of the active pill
 *      e.g. Dashboard 1 = primary (#E5F3FB bg / #0085DB text), Users v2 = success,
 *      Invoice = warning, Account Setting = secondary (neutral grey) …
 *
 *  HOW TO EDIT
 *  -----------
 *  • Add a page: add `{ id, title, icon, href }` in the right section.
 *  • Group pages: give an item `children` (renders a collapsible group).
 *  • Section caption: `{ navlabel: true, subheader: 'Apps' }`.
 *  • Active tint: `color: 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info'`.
 *      activeText: 'accent'  (default) → label + icon use the accent colour
 *      activeText: 'icon'    → only the icon is tinted, label stays text.primary
 *      activeText: 'neutral' → label + icon stay text.primary (MUI Charts / Trees / React Table)
 *  • Badge: `chip: '2', chipColor: 'secondary'`; outlined badge: `variant: 'outlined'`.
 *  • Second line: `subtitle: 'This is the sutitle'` (sic — matches the reference).
 *  • `disabled: true` greys the item out; `external: true` opens in a new tab.
 *  • Icons: any Solar name (https://icon-sets.iconify.design/solar/) — keep it a
 *    string literal so the offline icon bundler picks it up.
 * ----------------------------------------------------------------------------
 */

export type NavColor = 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info';

export interface NavItemDef {
  id: string;
  title: string;
  icon?: `solar:${string}`;
  href?: string;
  children?: NavItemDef[];
  color?: NavColor;
  activeText?: 'accent' | 'icon' | 'neutral';
  chip?: string;
  chipColor?: NavColor;
  variant?: 'filled' | 'outlined';
  subtitle?: string;
  disabled?: boolean;
  external?: boolean;
}

export interface NavCaptionDef {
  navlabel: true;
  id: string;
  subheader: string;
}

export type MenuEntry = NavItemDef | NavCaptionDef;

export const isCaption = (e: MenuEntry): e is NavCaptionDef => 'navlabel' in e;

/* Helper for leaf children (rendered with a small dot instead of an icon). */
const leaf = (id: string, title: string, href: string): NavItemDef => ({ id, title, href });

const MenuItems: MenuEntry[] = [
  /* ── HOME ─────────────────────────────────────────────────────────────── */
  { navlabel: true, id: 'cap-home', subheader: 'Home' },
  { id: 'dashboard1', title: 'Dashboard 1', icon: 'solar:screencast-2-line-duotone', href: '/', color: 'primary' },
  { id: 'dashboard2', title: 'Dashboard 2', icon: 'solar:chart-line-duotone', href: '/dashboards/dashboard2', color: 'secondary' },
  {
    id: 'frontend-pages',
    title: 'Frontend Pages',
    icon: 'solar:feed-line-duotone',
    color: 'primary',
    children: [
      leaf('fp-home', 'Homepage', '/frontend-pages/homepage'),
      leaf('fp-about', 'About Us', '/frontend-pages/about'),
      leaf('fp-blog', 'Blog', '/frontend-pages/blog'),
      leaf('fp-blog-details', 'Blog Details', '/frontend-pages/blog/Blog_1'),
      leaf('fp-contact', 'Contact', '/frontend-pages/contact'),
      leaf('fp-portfolio', 'Portfolio', '/frontend-pages/portfolio'),
      leaf('fp-pricing', 'Pricing', '/frontend-pages/pricing'),
    ],
  },

  /* ── APPS ─────────────────────────────────────────────────────────────── */
  { navlabel: true, id: 'cap-apps', subheader: 'Apps' },
  { id: 'contacts', title: 'Contacts', icon: 'solar:phone-line-duotone', href: '/apps/contacts', chip: '2', chipColor: 'secondary', color: 'primary' },
  {
    id: 'blog',
    title: 'Blog',
    icon: 'solar:align-vertical-spacing-line-duotone',
    color: 'success',
    children: [
      leaf('blog-posts', 'Posts', '/apps/blog/post'),
      leaf('blog-detail', 'Details', '/apps/blog/detail/streaming-video-way-before-it-was-cool-go-dark-tomorrow'),
    ],
  },
  {
    id: 'ecommerce',
    title: 'Ecommerce',
    icon: 'solar:smart-speaker-minimalistic-line-duotone',
    color: 'warning',
    children: [
      leaf('eco-shop', 'Shop', '/apps/ecommerce/shop'),
      leaf('eco-detail', 'Details', '/apps/ecommerce/detail/1'),
      leaf('eco-list', 'List', '/apps/ecommerce/list'),
      leaf('eco-checkout', 'Checkout', '/apps/ecommerce/checkout'),
      leaf('eco-add', 'Add Product', '/apps/ecommerce/add-product'),
      leaf('eco-edit', 'Edit Product', '/apps/ecommerce/edit-product'),
    ],
  },
  { id: 'chats', title: 'Chats', icon: 'solar:chat-round-unread-line-duotone', href: '/apps/chats', color: 'error' },
  {
    id: 'users',
    title: 'Users',
    icon: 'solar:user-rounded-line-duotone',
    color: 'primary',
    children: [
      leaf('users-profile', 'Profile', '/apps/user-profile/profile'),
      leaf('users-followers', 'Followers', '/apps/user-profile/followers'),
      leaf('users-friends', 'Friends', '/apps/user-profile/friends'),
      leaf('users-gallery', 'Gallery', '/apps/user-profile/gallery'),
    ],
  },
  {
    id: 'users-v2',
    title: 'Users v2',
    icon: 'solar:user-speak-line-duotone',
    color: 'success',
    children: [
      leaf('users2-profile', 'Profile', '/apps/user-profile-v2/profile'),
      leaf('users2-teams', 'Teams', '/apps/user-profile-v2/teams'),
      leaf('users2-projects', 'Projects', '/apps/user-profile-v2/projects'),
      leaf('users2-connections', 'Connections', '/apps/user-profile-v2/connections'),
    ],
  },
  { id: 'notes', title: 'Notes', icon: 'solar:notification-unread-line-duotone', href: '/apps/notes', color: 'secondary' },
  { id: 'calendar', title: 'Calendar', icon: 'solar:calendar-line-duotone', href: '/apps/calendar', color: 'success' },
  { id: 'email', title: 'Email', icon: 'solar:mailbox-line-duotone', href: '/apps/email', color: 'warning' },
  { id: 'tickets', title: 'Tickets', icon: 'solar:ticket-sale-line-duotone', href: '/apps/tickets', color: 'error' },
  { id: 'kanban', title: 'Kanban', icon: 'solar:notes-line-duotone', href: '/apps/kanban', color: 'info' },
  {
    id: 'invoice',
    title: 'Invoice',
    icon: 'solar:checklist-minimalistic-line-duotone',
    color: 'warning',
    children: [
      leaf('invoice-list', 'List', '/apps/invoice/list'),
      leaf('invoice-detail', 'Details', '/apps/invoice/detail/PineappleInc'),
      leaf('invoice-create', 'Create', '/apps/invoice/create'),
      leaf('invoice-edit', 'Edit', '/apps/invoice/edit/PineappleInc'),
    ],
  },

  /* ── PAGES ────────────────────────────────────────────────────────────── */
  { navlabel: true, id: 'cap-pages', subheader: 'Pages' },
  { id: 'rbac', title: 'Roll Base Access', icon: 'solar:archive-minimalistic-line-duotone', href: '/theme-pages/casl', color: 'success' },
  { id: 'pricing', title: 'Pricing', icon: 'solar:tag-price-line-duotone', href: '/theme-pages/pricing', color: 'primary', activeText: 'icon' },
  { id: 'account-setting', title: 'Account Setting', icon: 'solar:settings-minimalistic-line-duotone', href: '/theme-pages/account-settings', color: 'secondary' },
  { id: 'faq', title: 'FAQ', icon: 'solar:question-circle-line-duotone', href: '/theme-pages/faq', color: 'success' },
  { id: 'landingpage', title: 'Landingpage', icon: 'solar:layers-minimalistic-line-duotone', href: '/landingpage', color: 'warning', external: false },
  {
    id: 'widgets',
    title: 'Widgets',
    icon: 'solar:widget-add-line-duotone',
    color: 'error',
    children: [
      leaf('widgets-cards', 'Cards', '/widgets/cards'),
      leaf('widgets-banners', 'Banners', '/widgets/banners'),
      leaf('widgets-charts', 'Charts', '/widgets/charts'),
    ],
  },

  /* ── FORMS ────────────────────────────────────────────────────────────── */
  { navlabel: true, id: 'cap-forms', subheader: 'Forms' },
  {
    id: 'form-elements',
    title: 'Form Elements',
    icon: 'solar:widget-3-line-duotone',
    color: 'info',
    children: [
      leaf('fe-autocomplete', 'Autocomplete', '/forms/form-elements/autocomplete'),
      leaf('fe-button', 'Button', '/forms/form-elements/button'),
      leaf('fe-checkbox', 'Checkbox', '/forms/form-elements/checkbox'),
      leaf('fe-radio', 'Radio', '/forms/form-elements/radio'),
      leaf('fe-datetime', 'Date Time', '/forms/form-elements/date-time'),
      leaf('fe-slider', 'Slider', '/forms/form-elements/slider'),
      leaf('fe-switch', 'Switch', '/forms/form-elements/switch'),
    ],
  },
  { id: 'form-layout', title: 'Form Layout', icon: 'solar:widget-5-line-duotone', href: '/forms/form-layout', color: 'primary' },
  { id: 'form-horizontal', title: 'Form Horizontal', icon: 'solar:posts-carousel-horizontal-line-duotone', href: '/forms/form-horizontal', color: 'secondary' },
  { id: 'form-vertical', title: 'Form Vertical', icon: 'solar:posts-carousel-vertical-line-duotone', href: '/forms/form-vertical', color: 'warning' },
  { id: 'form-custom', title: 'Form Custom', icon: 'solar:menu-dots-circle-line-duotone', href: '/forms/form-custom', color: 'error' },
  { id: 'form-wizard', title: 'Form Wizard', icon: 'solar:receive-twice-square-line-duotone', href: '/forms/form-wizard', color: 'success' },
  { id: 'form-validation', title: 'Form Validation', icon: 'solar:shield-warning-line-duotone', href: '/forms/form-validation', color: 'info' },
  { id: 'form-tiptap', title: 'Tiptap Editor', icon: 'solar:gallery-edit-line-duotone', href: '/forms/form-tiptap', color: 'primary' },

  /* ── TABLES ───────────────────────────────────────────────────────────── */
  { navlabel: true, id: 'cap-tables', subheader: 'Tables' },
  { id: 'table-basic', title: 'Basic', icon: 'solar:tablet-line-duotone', href: '/tables/basic', color: 'success' },
  { id: 'table-collapsible', title: 'Collapsible', icon: 'solar:colour-tuning-line-duotone', href: '/tables/collapsible', color: 'warning' },
  { id: 'table-enhanced', title: 'Enhanced', icon: 'solar:airbuds-case-minimalistic-line-duotone', href: '/tables/enhanced', color: 'error' },
  { id: 'table-fixed-header', title: 'Fixed Header', icon: 'solar:list-check-line-duotone', href: '/tables/fixed-header', color: 'info' },
  { id: 'table-pagination', title: 'Pagination', icon: 'solar:flip-vertical-line-duotone', href: '/tables/pagination', color: 'primary' },
  { id: 'table-search', title: 'Search', icon: 'solar:card-search-line-duotone', href: '/tables/search', color: 'secondary' },
  {
    id: 'react-table',
    title: 'React Table',
    icon: 'solar:flip-vertical-line-duotone',
    color: 'primary',
    activeText: 'neutral',
    children: [
      leaf('rt-basic', 'Basic', '/react-tables/basic'),
      leaf('rt-dense', 'Dense', '/react-tables/dense'),
      leaf('rt-filter', 'Filter', '/react-tables/filter'),
      leaf('rt-row-selection', 'Row Selection', '/react-tables/row-selection'),
      leaf('rt-pagination', 'Pagination', '/react-tables/pagination'),
      leaf('rt-sorting', 'Sorting', '/react-tables/sorting'),
      leaf('rt-column-visibility', 'Column Visibility', '/react-tables/column-visibility'),
      leaf('rt-editable', 'Editable', '/react-tables/editable'),
      leaf('rt-expanding', 'Expanding', '/react-tables/expanding'),
      leaf('rt-sticky', 'Sticky', '/react-tables/sticky'),
      leaf('rt-empty', 'Empty', '/react-tables/empty'),
      leaf('rt-drag-drop', 'Drag & Drop', '/react-tables/drag-drop'),
    ],
  },

  /* ── MUI CHARTS ───────────────────────────────────────────────────────── */
  { navlabel: true, id: 'cap-mui-charts', subheader: 'Mui Charts' },
  { id: 'mui-bar', title: 'Bar Charts', icon: 'solar:chart-square-linear', href: '/muicharts/barcharts', color: 'primary', activeText: 'neutral' },
  {
    id: 'mui-line',
    title: 'Line Charts',
    icon: 'solar:chart-linear',
    color: 'primary',
    activeText: 'neutral',
    children: [leaf('mui-line-lines', 'Lines', '/muicharts/linecharts/line'), leaf('mui-line-area', 'Area', '/muicharts/linecharts/area')],
  },
  { id: 'mui-pie', title: 'Pie Charts', icon: 'solar:pie-chart-2-linear', href: '/muicharts/piecharts', color: 'primary', activeText: 'neutral' },
  { id: 'mui-scatter', title: 'Scatter Charts', icon: 'solar:align-bottom-linear', href: '/muicharts/scattercharts', color: 'primary', activeText: 'neutral' },
  { id: 'mui-sparkline', title: 'Sparkline Charts', icon: 'solar:chart-2-line-duotone', href: '/muicharts/sparklinecharts', color: 'primary', activeText: 'neutral' },
  { id: 'mui-gauge', title: 'Gauge Charts', icon: 'solar:pie-chart-linear', href: '/muicharts/gaugecharts', color: 'primary', activeText: 'neutral' },

  /* ── MUI TREES ────────────────────────────────────────────────────────── */
  { navlabel: true, id: 'cap-mui-trees', subheader: 'Mui Trees' },
  {
    id: 'treeview',
    title: 'TreeView',
    icon: 'solar:benzene-ring-linear',
    color: 'primary',
    activeText: 'neutral',
    children: [
      leaf('tree-items', 'Items', '/mui-trees/simpletree/simpletree-items'),
      leaf('tree-selection', 'Selection', '/mui-trees/simpletree/simpletree-selection'),
      leaf('tree-expansion', 'Expansion', '/mui-trees/simpletree/simpletree-expansion'),
      leaf('tree-customization', 'Customization', '/mui-trees/simpletree/simpletree-customization'),
      leaf('tree-focus', 'Focus', '/mui-trees/simpletree/simpletree-focus'),
    ],
  },

  /* ── UI ───────────────────────────────────────────────────────────────── */
  { navlabel: true, id: 'cap-ui', subheader: 'Ui' },
  {
    id: 'ui-components',
    title: 'Ui Components',
    icon: 'solar:code-scan-line-duotone',
    color: 'warning',
    children: [
      leaf('ui-alert', 'Alert', '/ui-components/alert'),
      leaf('ui-accordion', 'Accordion', '/ui-components/accordion'),
      leaf('ui-avatar', 'Avatar', '/ui-components/avatar'),
      leaf('ui-chip', 'Chip', '/ui-components/chip'),
      leaf('ui-dialog', 'Dialog', '/ui-components/dialog'),
      leaf('ui-list', 'List', '/ui-components/list'),
      leaf('ui-popover', 'Popover', '/ui-components/popover'),
      leaf('ui-rating', 'Rating', '/ui-components/rating'),
      leaf('ui-tabs', 'Tabs', '/ui-components/tabs'),
      leaf('ui-tooltip', 'Tooltip', '/ui-components/tooltip'),
      leaf('ui-transfer-list', 'Transfer List', '/ui-components/transfer-list'),
      leaf('ui-typography', 'Typography', '/ui-components/typography'),
    ],
  },

  /* ── CHARTS (ApexCharts) ──────────────────────────────────────────────── */
  { navlabel: true, id: 'cap-charts', subheader: 'Charts' },
  { id: 'chart-line', title: 'Line', icon: 'solar:align-right-line-duotone', href: '/charts/line', color: 'info' },
  { id: 'chart-gradient', title: 'Gradient', icon: 'solar:pie-chart-line-duotone', href: '/charts/gradient', color: 'primary' },
  { id: 'chart-area', title: 'Area', icon: 'solar:chart-square-line-duotone', href: '/charts/area', color: 'secondary' },
  { id: 'chart-candlestick', title: 'Candlestick', icon: 'solar:align-top-line-duotone', href: '/charts/candlestick', color: 'warning' },
  { id: 'chart-column', title: 'Column', icon: 'solar:align-left-line-duotone', href: '/charts/column', color: 'error' },
  { id: 'chart-doughnut', title: 'Doughtnut & Pie', icon: 'solar:pie-chart-3-bold-duotone', href: '/charts/doughnut', color: 'info' },
  { id: 'chart-radialbar', title: 'RadialBar & Radar', icon: 'solar:asteroid-line-duotone', href: '/charts/radialbar', color: 'primary' },

  /* ── AUTH ─────────────────────────────────────────────────────────────── */
  { navlabel: true, id: 'cap-auth', subheader: 'Auth' },
  {
    id: 'auth-login',
    title: 'Login',
    icon: 'solar:login-2-line-duotone',
    color: 'primary',
    children: [leaf('login-side', 'Side Login', '/auth/auth1/login'), leaf('login-boxed', 'Boxed Login', '/auth/auth2/login')],
  },
  {
    id: 'auth-register',
    title: 'Register',
    icon: 'solar:user-plus-rounded-line-duotone',
    color: 'secondary',
    children: [leaf('register-side', 'Side Register', '/auth/auth1/register'), leaf('register-boxed', 'Boxed Register', '/auth/auth2/register')],
  },
  {
    id: 'auth-forgot',
    title: 'Forgot Password',
    icon: 'solar:forbidden-line-duotone',
    color: 'success',
    children: [
      leaf('forgot-side', 'Side Forgot Password', '/auth/auth1/forgot-password'),
      leaf('forgot-boxed', 'Boxed Forgot Password', '/auth/auth2/forgot-password'),
    ],
  },
  {
    id: 'auth-two-steps',
    title: 'Two Steps',
    icon: 'solar:users-group-two-rounded-line-duotone',
    color: 'warning',
    children: [leaf('two-steps-side', 'Side Two Steps', '/auth/auth1/two-steps'), leaf('two-steps-boxed', 'Boxed Two Steps', '/auth/auth2/two-steps')],
  },
  { id: 'auth-error', title: 'Error', icon: 'solar:bug-line-duotone', href: '/auth/error', color: 'error' },
  { id: 'auth-maintenance', title: 'Maintenance', icon: 'solar:settings-line-duotone', href: '/auth/maintenance', color: 'info' },

  /* ── OTHER (menu feature demos) ───────────────────────────────────────── */
  { navlabel: true, id: 'cap-other', subheader: 'Other' },
  {
    id: 'menu-level',
    title: 'Menu Level',
    icon: 'solar:double-alt-arrow-down-bold-duotone',
    color: 'primary',
    children: [
      { id: 'level-1', title: 'Level 1', href: '/menulevel/1' },
      {
        id: 'level-1-1',
        title: 'Level 1.1',
        children: [
          { id: 'level-2', title: 'Level 2', href: '/menulevel/2' },
          {
            id: 'level-2-1',
            title: 'Level 2.1',
            children: [
              { id: 'level-3', title: 'Level 3', href: '/menulevel/3' },
              { id: 'level-3-1', title: 'Level 3.1', href: '/menulevel/3.1' },
            ],
          },
        ],
      },
    ],
  },
  { id: 'disabled', title: 'Disabled', icon: 'solar:forbidden-circle-line-duotone', href: '/disabled', disabled: true },
  { id: 'subcaption', title: 'SubCaption', subtitle: 'This is the sutitle', icon: 'solar:square-academic-cap-line-duotone', href: '/subcaption', color: 'primary' },
  { id: 'chip', title: 'Chip', icon: 'solar:archive-check-line-duotone', href: '/chip', chip: '9', chipColor: 'error', color: 'primary' },
  { id: 'outlined', title: 'Outlined', icon: 'solar:smile-circle-line-duotone', href: '/outlined', chip: 'outline', variant: 'outlined', chipColor: 'primary', color: 'primary' },
  { id: 'external-link', title: 'External Link', icon: 'solar:link-line-duotone', href: 'https://google.com', external: true },
];

export default MenuItems;

/* ── Utilities shared by the sidebar, horizontal nav and header search ─── */

/** Flatten all leaf items (with href) — used by the "Quick Page Links" search. */
export const flattenMenu = (entries: MenuEntry[] = MenuItems): NavItemDef[] =>
  entries.flatMap((e) => (isCaption(e) ? [] : e.children ? flattenMenu(e.children) : e.href ? [e] : []));

/** True when `item` (or one of its descendants) matches the current path. */
export const isItemActive = (item: NavItemDef, pathname: string): boolean => {
  if (item.href && !item.external) {
    if (item.href === '/') return pathname === '/';
    if (pathname === item.href || pathname.startsWith(item.href + '/')) return true;
  }
  return !!item.children?.some((c) => isItemActive(c, pathname));
};
