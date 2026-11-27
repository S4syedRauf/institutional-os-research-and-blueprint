/**
 * NotCaptured — rendered for sidebar links whose page was NOT part of the
 * 158 reference screenshots (e.g. Email, Tickets, Kanban, Menu Level demos).
 * The route exists so navigation, active states and breadcrumbs work; build
 * the real page in a module and register it in that module's routes.tsx —
 * the module route automatically replaces this placeholder.
 */
import { Box, Button, Card, CardContent, Stack, Typography } from '@mui/material';
import { Link, useLocation } from 'react-router';
import { Breadcrumb, PageContainer } from '@/components/shared';
import { SolarIcon } from '@/icons';
import { flattenMenu } from '@/layouts/full/vertical/sidebar/MenuItems';

const NotCaptured = () => {
  const { pathname } = useLocation();
  const item = flattenMenu().find((i) => i.href === pathname);
  const title = item?.title ?? 'Page';

  return (
    <PageContainer title={title} description="Placeholder for a page outside the captured reference set">
      <Breadcrumb title={title} items={[{ title: 'Home', to: '/' }, { title }]} />
      <Card>
        <CardContent>
          <Stack alignItems="center" spacing={2} sx={{ py: 6, textAlign: 'center' }}>
            <Box sx={{ width: 72, height: 72, borderRadius: '50%', bgcolor: 'primary.light', color: 'primary.main', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <SolarIcon icon={item?.icon ?? 'solar:document-text-line-duotone'} size={34} />
            </Box>
            <Typography variant="h4">{title}</Typography>
            <Typography color="text.secondary" sx={{ maxWidth: 520 }}>
              This page is in the navigation of the reference UI but was not included in the screenshot set, so no
              pixel-exact replica exists yet. Use the shared components (ParentCard, DashboardCard, BlankCard …) to
              build it inside a module under <code>src/modules/</code>.
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Route: <code>{pathname}</code>
            </Typography>
            <Button component={Link} to="/" variant="contained">
              Back to Dashboard
            </Button>
          </Stack>
        </CardContent>
      </Card>
    </PageContainer>
  );
};

export default NotCaptured;
