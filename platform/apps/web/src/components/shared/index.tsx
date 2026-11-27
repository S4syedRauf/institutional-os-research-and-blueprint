/**
 * ============================================================================
 *  SHARED LAYOUT PRIMITIVES
 * ============================================================================
 *  PageContainer  – sets <title>/<meta description>, wraps a page.
 *  Breadcrumb     – white card with page title (left) and "Home • Page" (right).
 *                   [measured] screenshot 152: ~84px tall, 24px side padding,
 *                   ~30px bottom margin, title 20px/600.
 *  DashboardCard  – KPI/dashboard card: 30px padding, h5 title, muted subtitle,
 *                   optional action (top-right) and footer.
 *  ParentCard     – demo/section card used by UI, Form, Table and Chart pages:
 *                   header row (18px/600 title, 16px×24px padding) + divider
 *                   + 24px content area. [measured] screenshot 152.
 *  ChildCard      – bordered inner card used inside ParentCard grids.
 *  BlankCard      – card without padding (tables, media, galleries).
 * ----------------------------------------------------------------------------
 */
import { useEffect, type ReactNode } from 'react';
import { Box, Breadcrumbs, Card, CardContent, Divider, Link, Stack, Typography, type SxProps, type Theme } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { BRAND } from '@/config/theme.config';

/* ── PageContainer ──────────────────────────────────────────────────────── */
export interface PageContainerProps {
  title?: string;
  description?: string;
  children: ReactNode;
}

export const PageContainer = ({ title, description, children }: PageContainerProps) => {
  useEffect(() => {
    if (title) document.title = `${title} | ${BRAND.name}`;
    if (description) {
      let meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', 'description');
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', description);
    }
  }, [title, description]);
  return <Box>{children}</Box>;
};

/* ── Breadcrumb ─────────────────────────────────────────────────────────── */
export interface BreadcrumbItem {
  title: string;
  to?: string;
}
export interface BreadcrumbProps {
  title: string;
  items?: BreadcrumbItem[];
  /** Optional element on the far right (e.g. illustration or buttons). */
  children?: ReactNode;
}

export const Breadcrumb = ({ title, items = [], children }: BreadcrumbProps) => (
  <Card sx={{ mb: '30px', px: 3, py: '26px' }}>
    <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2} flexWrap="wrap">
      <Typography variant="h4" sx={{ fontSize: '1.25rem' }}>
        {title}
      </Typography>
      <Stack direction="row" alignItems="center" spacing={2}>
        <Breadcrumbs
          separator={<Box component="span" sx={{ width: 4, height: 4, borderRadius: '50%', bgcolor: 'text.secondary', display: 'inline-block' }} />}
          aria-label="breadcrumb"
        >
          {items.map((item) =>
            item.to ? (
              <Link key={item.title} component={RouterLink} to={item.to} underline="none" color="text.primary" sx={{ fontSize: '0.875rem' }}>
                {item.title}
              </Link>
            ) : (
              <Typography key={item.title} color="text.primary" sx={{ fontSize: '0.875rem' }}>
                {item.title}
              </Typography>
            ),
          )}
        </Breadcrumbs>
        {children}
      </Stack>
    </Stack>
  </Card>
);

/* ── DashboardCard ──────────────────────────────────────────────────────── */
export interface DashboardCardProps {
  title?: ReactNode;
  subtitle?: ReactNode;
  /** Top-right element: value, chip, select, menu button … */
  action?: ReactNode;
  footer?: ReactNode;
  /** Element rendered between header and content (e.g. tabs). */
  middleContent?: ReactNode;
  children?: ReactNode;
  sx?: SxProps<Theme>;
  contentSx?: SxProps<Theme>;
}

export const DashboardCard = ({ title, subtitle, action, footer, middleContent, children, sx, contentSx }: DashboardCardProps) => (
  <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', ...sx }}>
    <CardContent sx={{ flexGrow: 1, ...contentSx }}>
      {(title || action) && (
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2} mb={children ? 3 : 0}>
          <Box>
            {title && <Typography variant="h5">{title}</Typography>}
            {subtitle && (
              <Typography variant="subtitle2" color="text.secondary" sx={{ mt: 0.25 }}>
                {subtitle}
              </Typography>
            )}
          </Box>
          {action}
        </Stack>
      )}
      {middleContent}
      {children}
    </CardContent>
    {footer}
  </Card>
);

/* ── ParentCard ─────────────────────────────────────────────────────────── */
export interface ParentCardProps {
  title: ReactNode;
  /** Right side of the header (e.g. code button, action). */
  action?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  contentSx?: SxProps<Theme>;
  sx?: SxProps<Theme>;
}

export const ParentCard = ({ title, action, footer, children, contentSx, sx }: ParentCardProps) => (
  <Card sx={{ p: 0, ...sx }}>
    <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 3, py: 2, minHeight: 56 }}>
      <Typography variant="h5">{title}</Typography>
      {action}
    </Stack>
    <Divider />
    <CardContent sx={{ p: 3, '&:last-child': { pb: 3 }, ...contentSx }}>{children}</CardContent>
    {footer && (
      <>
        <Divider />
        <Box sx={{ px: 3, py: 2 }}>{footer}</Box>
      </>
    )}
  </Card>
);

/* ── ChildCard ──────────────────────────────────────────────────────────── */
export interface ChildCardProps {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  sx?: SxProps<Theme>;
}

export const ChildCard = ({ title, action, children, sx }: ChildCardProps) => (
  <Card sx={{ p: 0, boxShadow: 'none', border: (t) => `1px solid ${t.palette.divider}`, height: '100%', ...sx }}>
    {title && (
      <>
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 2.5, py: 1.75 }}>
          <Typography variant="h6">{title}</Typography>
          {action}
        </Stack>
        <Divider />
      </>
    )}
    <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>{children}</CardContent>
  </Card>
);

/* ── BlankCard ──────────────────────────────────────────────────────────── */
export const BlankCard = ({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) => (
  <Card sx={{ p: 0, position: 'relative', overflow: 'hidden', ...sx }}>{children}</Card>
);
