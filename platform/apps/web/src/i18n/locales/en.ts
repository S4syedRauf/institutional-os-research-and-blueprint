/**
 * English — the source language. Every translatable key is listed here so
 * translators can see the full set; values equal the keys.
 */
export const KEYS = [
  /* Sidebar captions */
  'Home', 'Apps', 'Pages', 'Forms', 'Tables', 'Mui Charts', 'Mui Trees', 'Ui', 'Charts', 'Auth', 'Other',
  /* Sidebar items */
  'Dashboard 1', 'Dashboard 2', 'Frontend Pages', 'Contacts', 'Blog', 'Ecommerce', 'Chats', 'Users', 'Users v2',
  'Notes', 'Calendar', 'Email', 'Tickets', 'Kanban', 'Invoice', 'Roll Base Access', 'Pricing', 'Account Setting',
  'FAQ', 'Landingpage', 'Widgets', 'Form Elements', 'Form Layout', 'Form Horizontal', 'Form Vertical', 'Form Custom',
  'Form Wizard', 'Form Validation', 'Tiptap Editor', 'Basic', 'Collapsible', 'Enhanced', 'Fixed Header', 'Pagination',
  'Search', 'React Table', 'Bar Charts', 'Line Charts', 'Pie Charts', 'Scatter Charts', 'Sparkline Charts',
  'Gauge Charts', 'TreeView', 'Ui Components', 'Line', 'Gradient', 'Area', 'Candlestick', 'Column', 'Doughtnut & Pie',
  'RadialBar & Radar', 'Login', 'Register', 'Forgot Password', 'Two Steps', 'Error', 'Maintenance', 'Menu Level',
  'Disabled', 'SubCaption', 'Chip', 'Outlined', 'External Link',
  /* Header */
  'Try to searching', 'Search here', 'Quick Page Links', 'Notifications', 'new', 'See all Notifications',
  'User Profile', 'My Profile', 'Account Settings', 'My Inbox', 'Messages & Emails', 'My Tasks',
  'To-do and Daily Tasks', 'Log out', 'Shopping Cart', 'Cart is Empty', 'Go back to Shopping', 'Settings',
] as const;

const en: Record<string, string> = Object.fromEntries(KEYS.map((k) => [k, k]));
export default en;
