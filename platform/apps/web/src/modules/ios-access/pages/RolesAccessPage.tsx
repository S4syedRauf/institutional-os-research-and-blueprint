/**
 * RolesAccessPage — every role grant, where it applies and how far it reaches.
 * ----------------------------------------------------------------------------
 * Spike source: dashboards stat cards (components/ios KpiCard), react-tables
 * Filter/Pagination tables (components/ios DataTable), StatusChip recipe
 * (TonePill), MUI Alert as themed by Spike, PageContainer + Breadcrumb.
 * Why it matters (ADR-0002, ADR-0005): a role is always granted *at a node* of the
 * organisation tree and only reaches that node and below; grants are
 * effective-dated. Vendor support has no standing access at all (blueprint
 * v3 trust promise: break-glass only, time-boxed and audited).
 * Customise: columns below; status rules in ../data/access.ts.
 */
import { useMemo, useState } from 'react';
import { Alert, Box, Stack, Typography } from '@mui/material';
import { createColumnHelper } from '@tanstack/react-table';
import { Breadcrumb, PageContainer } from '@/components/shared';
import { EmptyState, ErrorState, KpiCard, LoadingRows, Ltr, PathChip, PersonCell, TonePill, type Tone } from '@/components/ios';
import { DataTable } from '@/components/ios/DataTable';
import { FilterSelect, SearchField } from '@/components/ios/Toolbar';
import { ACCOUNT_KIND, ROLE, formatDate } from '@/components/ios/labels';
import { SolarIcon } from '@/icons';
import { useResource } from '@/data-access/api';
import type { RoleName } from '@/data-access/types';
import { accountsWithoutGrant, filterGrants, joinGrants, type GrantRow, type GrantStatus } from '../data/access';

const CARD_GAP = 20; // Spike dashboards card gap.

const STATUS: Record<GrantStatus, { label: string; tone: Tone }> = {
  active: { label: 'Active', tone: 'success' },
  expiring: { label: 'Expiring soon', tone: 'warning' },
  scheduled: { label: 'Scheduled', tone: 'info' },
  ended: { label: 'Ended', tone: 'secondary' },
};

const col = createColumnHelper<GrantRow>();
const columns = [
  col.accessor((r) => (r.person ? `${r.person.givenName} ${r.person.familyName}` : (r.account?.subject ?? '')), {
    id: 'holder',
    header: 'Holder',
    meta: { width: '27%' },
    cell: ({ row }) => {
      const { person, account } = row.original;
      return person ? <PersonCell given={person.givenName} family={person.familyName} secondary={account?.email} /> : <Typography>{account?.subject ?? 'Unknown account'}</Typography>;
    },
  }),
  col.accessor('role', {
    header: 'Role',
    meta: { width: '17%' },
    cell: ({ getValue }) => {
      const r = ROLE[getValue()];
      return (
        <Stack direction="row" spacing={0.5} alignItems="center">
          <TonePill tone={r.tone}>{r.label}</TonePill>
          {r.admin && <Box component="span" title="Administrative role" sx={{ color: 'text.secondary', display: 'inline-flex' }}><SolarIcon icon="solar:shield-keyhole-line-duotone" size={16} /></Box>}
        </Stack>
      );
    },
  }),
  col.accessor('scopeName', {
    header: 'Applies at',
    meta: { width: '26%' },
    cell: ({ row }) => (
      <Stack spacing={0.5} alignItems="flex-start">
        <Typography sx={{ fontSize: '0.875rem' }}>{row.original.scopeName}</Typography>
        <PathChip path={row.original.scopePath} />
      </Stack>
    ),
  }),
  col.accessor('reach', {
    header: 'Reach',
    meta: { width: '10%' },
    cell: ({ getValue }) => <Typography sx={{ fontSize: '0.875rem', fontWeight: 600 }}>{getValue()} <Typography component="span" color="text.secondary" sx={{ fontSize: '0.75rem', fontWeight: 400 }}>people</Typography></Typography>,
  }),
  col.accessor('validFrom', {
    header: 'Valid',
    meta: { width: '20%' },
    cell: ({ row }) => {
      const g = row.original;
      return (
        <Stack spacing={0.5} alignItems="flex-start">
          <Typography sx={{ fontSize: '0.875rem', whiteSpace: 'nowrap' }}><Ltr>{formatDate(g.validFrom)} – {g.validTo ? formatDate(g.validTo) : 'open-ended'}</Ltr></Typography>
          <TonePill tone={STATUS[g.status].tone}>{STATUS[g.status].label}</TonePill>
        </Stack>
      );
    },
  }),
];

const ROLE_OPTIONS = [
  { value: 'all', label: 'All roles' },
  ...(Object.keys(ROLE) as RoleName[]).map((k) => ({ value: k, label: ROLE[k].label })),
];

const RolesAccessPage = () => {
  const grants = useResource((api) => api.grants());
  const accounts = useResource((api) => api.accounts());
  const people = useResource((api) => api.people());
  const units = useResource((api) => api.orgUnits());
  const [query, setQuery] = useState('');
  const [role, setRole] = useState<RoleName | 'all'>('all');

  const joined = useMemo(() => {
    const name = (path: string) => units.data?.find((u) => u.path === path)?.name ?? path;
    return joinGrants(grants.data ?? [], accounts.data ?? [], people.data ?? [], name);
  }, [grants.data, accounts.data, people.data, units.data]);
  const rows = useMemo(() => filterGrants(joined, { query, role }), [joined, query, role]);
  const noGrant = useMemo(() => accountsWithoutGrant(accounts.data ?? [], grants.data ?? []), [accounts.data, grants.data]);
  const error = grants.error ?? accounts.error ?? people.error ?? units.error;
  const loading = grants.loading || accounts.loading || people.loading || units.loading;
  const live = joined.filter((g) => g.status === 'active' || g.status === 'expiring');

  return (
    <PageContainer title="Roles & Access" description="Role grants scoped to the organisation tree, with validity windows">
      <Breadcrumb title="Roles & Access" items={[{ to: '/', title: 'Home' }, { title: 'Trust & Security' }, { title: 'Roles & Access' }]} />
      {error ? (
        <ErrorState error={error} />
      ) : loading ? (
        <LoadingRows rows={8} />
      ) : (
        <Stack spacing={`${CARD_GAP}px`}>
          <Box sx={{ display: 'grid', gap: `${CARD_GAP}px`, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' } }}>
            <KpiCard title="Live grants" subtitle="Valid today" value={live.length} icon="solar:shield-user-line-duotone" tone="primary" />
            <KpiCard title="Admin grants" subtitle="Can change settings" value={live.filter((g) => ROLE[g.role].admin).length} icon="solar:shield-keyhole-line-duotone" tone="warning" />
            <KpiCard title="Time-boxed" subtitle="Have an end date" value={joined.filter((g) => g.validTo !== null).length} icon="solar:clock-circle-line-duotone" tone="info" />
            <KpiCard title="No standing access" subtitle="Accounts without a grant" value={noGrant.length} icon="solar:user-block-line-duotone" tone="success" />
          </Box>
          {noGrant.length > 0 && (
            <Alert severity="success" icon={<SolarIcon icon="solar:shield-check-line-duotone" size={22} />}>
              {noGrant.map((a) => `${ACCOUNT_KIND[a.kind].label} (${a.email})`).join(', ')} can authenticate but reaches no data. Access needs a time-boxed, audited break-glass grant.
            </Alert>
          )}
          <DataTable
            title="Role grants"
            subtitle="A role reaches the node it is granted at and everything below it"
            data={rows}
            columns={columns}
            getRowId={(g) => g.id}
            initialSorting={[{ id: 'reach', desc: true }]}
            toolbar={
              <>
                <SearchField value={query} onChange={setQuery} placeholder="Search holder, email or unit" label="Search grants" />
                <FilterSelect label="Role" value={role} onChange={(v) => setRole(v as RoleName | 'all')} options={ROLE_OPTIONS} />
              </>
            }
            empty={<EmptyState icon="solar:shield-user-line-duotone" title="No grants match">Try another holder or role.</EmptyState>}
          />
        </Stack>
      )}
    </PageContainer>
  );
};

export default RolesAccessPage;
