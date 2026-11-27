/**
 * OverviewPage — institution-os home ("/") for a group or institution admin.
 * ----------------------------------------------------------------------------
 * Spike source: modules/dashboards/pages/DashboardPage.tsx (card grid with a
 * 20px gap, WelcomeCard + OrderStat tiles, MetricHeader, LinearProgress
 * rows) and dashboards/components/OrdersChart.tsx (ApexCharts options built
 * from theme.palette so presets and dark mode re-tint the chart).
 * Shows only Gate 0 facts: organisation shape, people by account kind, the
 * trust-spine success criteria and the latest audit events.
 * Customise: CARD_GAP / CHART_HEIGHT below; data comes from useResource().
 */
import { Alert, Box, Card, Divider, LinearProgress, Stack, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import Chart from 'react-apexcharts';
import type { ApexOptions } from 'apexcharts';
import { Link as RouterLink } from 'react-router';
import { DashboardCard, PageContainer } from '@/components/shared';
import ImageSlot from '@/components/shared/ImageSlot';
import { ErrorState, IconTile, KpiCard, LoadingRows, Ltr, TonePill, type Tone } from '@/components/ios';
import { ACCOUNT_KIND, formatDateTime } from '@/components/ios/labels';
import { useApi, useResource } from '@/data-access/api';
import { loadTrustReport, summariseTrust, type TrustStatus } from '@/data-access/trust';
import type { AccountKind, AuditEvent, OrgUnit, PersonRow } from '@/data-access/types';

const CARD_GAP = 20; // Spike dashboards [measured] 001–005
const CHART_HEIGHT = 230;

const Stat = ({ icon, value, label, tone }: { icon: `solar:${string}`; value: string; label: string; tone: Tone }) => (
  <Stack direction="row" spacing={1.25} alignItems="center">
    <IconTile icon={icon} tone={tone} />
    <Box>
      <Typography variant="body2" sx={{ fontWeight: 600 }}>{value}</Typography>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
    </Box>
  </Stack>
);

const WelcomeCard = ({ name, tenant, units }: { name: string; tenant: string; units: OrgUnit[] }) => {
  const count = (k: OrgUnit['kind']) => units.filter((u) => u.kind === k).length;
  return (
    <DashboardCard sx={{ overflow: 'hidden' }} contentSx={{ p: 3, '&:last-child': { pb: 3 } }}>
      <Typography variant="h6" sx={{ fontSize: '1rem', lineHeight: 1.25 }}>Welcome back, {name.split(' ')[0]}</Typography>
      <Typography variant="body2" color="text.secondary">{tenant} at a glance</Typography>
      <Box sx={{ minHeight: 172, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}>
        <Stack spacing={1.75} sx={{ minWidth: 0 }}>
          <Stat icon="solar:square-academic-cap-line-duotone" value={`${count('institution')} institutions`} label="School and college" tone="success" />
          <Stat icon="solar:buildings-line-duotone" value={`${count('campus')} campuses`} label="Across the group" tone="warning" />
          <Stat icon="solar:home-2-line-duotone" value={`${count('unit')} units`} label="Wings and departments" tone="info" />
        </Stack>
        <ImageSlot id="ios-overview.welcome.illustration" width="150px" height="106px" fit="contain" compact sx={{ flexShrink: 0, alignSelf: 'flex-end', display: { xs: 'none', sm: 'block' }, bgcolor: 'transparent', border: 0 }} />
      </Box>
    </DashboardCard>
  );
};

const PeopleMixCard = ({ people }: { people: PersonRow[] }) => {
  const theme = useTheme();
  const kinds: AccountKind[] = ['student', 'staff', 'guardian'];
  const series = kinds.map((k) => people.filter((p) => p.kinds.includes(k)).length);
  const options: ApexOptions = {
    chart: { type: 'donut', animations: { enabled: false }, foreColor: theme.palette.text.secondary },
    labels: kinds.map((k) => ACCOUNT_KIND[k].label),
    colors: [theme.palette.success.main, theme.palette.primary.main, theme.palette.warning.main],
    dataLabels: { enabled: false },
    stroke: { width: 0 },
    legend: { position: 'bottom', fontSize: '12px', labels: { colors: theme.palette.text.secondary } },
    plotOptions: { pie: { donut: { size: '72%', labels: { show: true, total: { show: true, label: 'People', color: theme.palette.text.secondary } } } } },
    tooltip: { theme: theme.palette.mode },
  };
  return (
    <DashboardCard title="People by role" subtitle="Accounts linked to a person">
      <Chart options={options} series={series} type="donut" height={CHART_HEIGHT} width="100%" />
    </DashboardCard>
  );
};

const TRUST_ICON: Record<TrustStatus, { icon: `solar:${string}`; tone: 'success' | 'error' | 'secondary' }> = {
  proven: { icon: 'solar:verified-check-line-duotone', tone: 'success' },
  failing: { icon: 'solar:close-circle-line-duotone', tone: 'error' },
  unverified: { icon: 'solar:question-circle-line-duotone', tone: 'secondary' },
};
const TrustSpineCard = () => {
  const report = loadTrustReport();
  const s = summariseTrust(report.checks);
  return (
    <DashboardCard
      title="Trust spine"
      subtitle={report.generatedAt ? `Generated from test output · ${report.generatedAt.slice(0, 10)}${report.commit ? ` · ${report.commit.slice(0, 7)}` : ''}` : 'No test report in this build'}
      action={<TonePill tone={s.failing > 0 ? 'error' : s.proven === s.total ? 'success' : 'warning'}>{s.proven}/{s.total} proven</TonePill>}
    >
      <LinearProgress variant="determinate" value={(s.proven / s.total) * 100} color={s.failing > 0 ? 'error' : 'success'} sx={{ height: 4, mb: 2 }} />
      <Stack spacing={1.25}>
        {report.checks.map((c) => (
          <Stack key={c.id} direction="row" spacing={1.25} alignItems="flex-start">
            <IconTile icon={TRUST_ICON[c.status].icon} tone={TRUST_ICON[c.status].tone} size={28} />
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{c.title} · {c.status}</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.35 }}>{c.status === 'proven' ? c.proof : c.reason}</Typography>
            </Box>
          </Stack>
        ))}
      </Stack>
    </DashboardCard>
  );
};
const RecentAuditCard = ({ events }: { events: AuditEvent[] }) => (
  <DashboardCard
    title="Latest audit events"
    subtitle="Append-only, hash-chained ledger"
    action={<Typography component={RouterLink} to="/audit" variant="body2" sx={{ color: 'primary.main', textDecoration: 'none', fontWeight: 500 }}>View ledger</Typography>}
    contentSx={{ p: 3, '&:last-child': { pb: 1 } }}
  >
    <Stack divider={<Divider flexItem />}>
      {events.slice(0, 6).map((e) => (
        <Stack key={e.seq} direction="row" spacing={2} alignItems="center" sx={{ py: 1.25 }}>
          <Typography variant="body2" color="text.secondary" sx={{ width: 36, fontVariantNumeric: 'tabular-nums' }}>#{e.seq}</Typography>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>{e.action}</Typography>
            <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>{e.objectType}{e.objectId ? ` · ${e.objectId}` : ''}</Typography>
          </Box>
          <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}><Ltr>{formatDateTime(e.occurredAt)}</Ltr></Typography>
        </Stack>
      ))}
    </Stack>
  </DashboardCard>
);

const CampusCard = ({ units, people }: { units: OrgUnit[]; people: PersonRow[] }) => {
  const campuses = units.filter((u) => u.kind === 'campus');
  const tones: Tone[] = ['primary', 'warning', 'success', 'info'];
  const total = Math.max(1, people.length);
  return (
    <DashboardCard title="People by campus" subtitle="Records under each campus path">
      <Stack spacing={2.25}>
        {campuses.map((c, i) => {
          const n = people.filter((p) => p.orgPath === c.path || p.orgPath.startsWith(`${c.path}.`)).length;
          return (
            <Box key={c.id}>
              <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.75 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{c.name}</Typography>
                <Typography variant="body2">{n}</Typography>
              </Stack>
              <LinearProgress variant="determinate" value={(n / total) * 100} color={tones[i % tones.length]} sx={{ height: 4 }} />
            </Box>
          );
        })}
      </Stack>
    </DashboardCard>
  );
};

const OverviewPage = () => {
  const api = useApi();
  const session = useResource((a) => a.session());
  const units = useResource((a) => a.orgUnits());
  const people = useResource((a) => a.people());
  const audit = useResource((a) => a.auditEvents());
  const ready = session.data && units.data && people.data && audit.data
    ? { session: session.data, units: units.data, people: people.data, audit: audit.data }
    : null;
  const error = session.error ?? units.error ?? people.error ?? audit.error;
  const count = (k: AccountKind) => people.data?.filter((p) => p.kinds.includes(k)).length ?? 0;

  return (
    <PageContainer title="Overview" description="Institution overview">
      {api.mode === 'demo' && (
        <Alert severity="info" sx={{ mb: `${CARD_GAP}px` }}>
          You are viewing the demo tenant. Every number on this screen comes from the same shapes the API will serve; row-level security is enforced in PostgreSQL, not in the browser.
        </Alert>
      )}
      {error ? (
        <Card><ErrorState error={error} /></Card>
      ) : !ready ? (
        <Card><LoadingRows rows={6} /></Card>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${CARD_GAP}px` }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.6fr 1fr 1fr 1fr' }, gap: `${CARD_GAP}px` }}>
            <WelcomeCard name={ready.session.displayName} tenant={ready.session.tenant.name} units={ready.units} />
            <KpiCard title="Learners" subtitle="School and college" value={count('student')} icon="solar:square-academic-cap-line-duotone" tone="success" />
            <KpiCard title="Staff" subtitle="With scoped roles" value={count('staff')} icon="solar:user-id-line-duotone" tone="primary" />
            <KpiCard title="Guardians" subtitle="Linked to children" value={count('guardian')} icon="solar:users-group-two-rounded-line-duotone" tone="warning" />
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', lg: '1fr 1fr 1.2fr' }, gap: `${CARD_GAP}px` }}>
            <PeopleMixCard people={ready.people} />
            <CampusCard units={ready.units} people={ready.people} />
            <TrustSpineCard />
          </Box>
          <RecentAuditCard events={ready.audit} />
        </Box>
      )}
    </PageContainer>
  );
};

export default OverviewPage;
