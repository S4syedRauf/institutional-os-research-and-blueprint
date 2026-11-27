/**
 * PeoplePage — the tenant directory (staff, guardians, learners, support).
 * ----------------------------------------------------------------------------
 * Spike source: modules/react-tables (Filter + Pagination tables) via
 * components/ios/DataTable; AvatarCell layout via components/ios PersonCell;
 * StatusChip recipe via TonePill; PageContainer + Breadcrumb frame.
 * Why it matters (blueprint v3 §2, Gate 0): one person record per human, many
 * accounts and roles hang off it. Date of birth is classified *restricted*
 * (ADR-0002, task T7), so the directory never shows it; reading it is a
 * purpose-bound, audited action (see the Audit Ledger: person.restricted_read).
 * Customise: columns below; filters in ../data/filters.ts.
 */
import { useMemo, useState } from 'react';
import { Stack, Tooltip, Typography } from '@mui/material';
import { createColumnHelper } from '@tanstack/react-table';
import { Breadcrumb, PageContainer } from '@/components/shared';
import { EmptyState, ErrorState, LoadingRows, Ltr, PathChip, PersonCell, TonePill } from '@/components/ios';
import { DataTable } from '@/components/ios/DataTable';
import { FilterSelect, SearchField } from '@/components/ios/Toolbar';
import { ACCOUNT_KIND, formatDate } from '@/components/ios/labels';
import { SolarIcon } from '@/icons';
import { useResource } from '@/data-access/api';
import type { AccountKind, OrgUnit, PersonRow } from '@/data-access/types';
import { filterPeople, type PeopleFilter } from '../data/filters';

const col = createColumnHelper<PersonRow>();
const columns = [
  col.accessor((p) => `${p.givenName} ${p.familyName}`, {
    id: 'name',
    header: 'Name',
    meta: { width: '30%' },
    cell: ({ row }) => <PersonCell given={row.original.givenName} family={row.original.familyName} secondary={row.original.email ?? 'No sign-in email'} />,
  }),
  col.accessor((p) => p.kinds.join(','), {
    id: 'kind',
    header: 'Account',
    meta: { width: '16%' },
    cell: ({ row }) => (
      <Stack direction="row" spacing={0.5}>
        {row.original.kinds.map((k) => <TonePill key={k} tone={ACCOUNT_KIND[k].tone}>{ACCOUNT_KIND[k].label}</TonePill>)}
      </Stack>
    ),
  }),
  col.accessor('orgName', {
    header: 'Home unit',
    meta: { width: '30%' },
    cell: ({ row }) => (
      <Stack spacing={0.5} alignItems="flex-start">
        <Typography sx={{ fontSize: '0.875rem' }}>{row.original.orgName}</Typography>
        <PathChip path={row.original.orgPath} />
      </Stack>
    ),
  }),
  col.display({
    id: 'dob',
    header: 'Date of birth',
    meta: { width: '12%' },
    cell: ({ row }) =>
      row.original.dateOfBirth ? (
        <Tooltip title="Restricted field: reading it needs a stated purpose and is written to the audit ledger">
          <Stack direction="row" alignItems="center" spacing={0.5} sx={{ color: 'text.secondary', width: 'fit-content' }}>
            <SolarIcon icon="solar:lock-keyhole-minimalistic-line-duotone" size={16} />
            <Typography sx={{ fontSize: '0.75rem' }}>Restricted</Typography>
          </Stack>
        </Tooltip>
      ) : (
        <Typography color="text.secondary" sx={{ fontSize: '0.75rem' }}>—</Typography>
      ),
  }),
  col.accessor('createdAt', {
    header: 'Added',
    meta: { width: '12%' },
    cell: ({ getValue }) => <Typography sx={{ fontSize: '0.875rem', whiteSpace: 'nowrap' }}><Ltr>{formatDate(getValue())}</Ltr></Typography>,
  }),
];

const KIND_OPTIONS = [
  { value: 'all', label: 'All accounts' },
  ...(Object.keys(ACCOUNT_KIND) as AccountKind[]).map((k) => ({ value: k, label: ACCOUNT_KIND[k].label })),
];

/** Group › institution › campus options, indented by depth. */
const scopeOptions = (units: OrgUnit[]) => [
  { value: 'all', label: 'Whole trust' },
  ...units
    .filter((u) => u.kind !== 'group')
    .map((u) => ({ value: u.path, label: `${'\u2003'.repeat(u.path.split('.').length - 2)}${u.name}` })),
];

const PeoplePage = () => {
  const people = useResource((api) => api.people());
  const units = useResource((api) => api.orgUnits());
  const [filter, setFilter] = useState<PeopleFilter>({ query: '', kind: 'all', scope: 'all' });
  const rows = useMemo(() => filterPeople(people.data ?? [], filter), [people.data, filter]);

  return (
    <PageContainer title="People" description="Everyone in the trust: staff, guardians, learners and support accounts">
      <Breadcrumb title="People" items={[{ to: '/', title: 'Home' }, { title: 'Organisation' }, { title: 'People' }]} />
      {people.error ? (
        <ErrorState error={people.error} />
      ) : people.loading ? (
        <LoadingRows rows={8} />
      ) : (
        <DataTable
          title="Directory"
          subtitle="One person record per human; accounts and roles hang off it"
          data={rows}
          columns={columns}
          getRowId={(p) => p.id}
          initialSorting={[{ id: 'name', desc: false }]}
          toolbar={
            <>
              <SearchField value={filter.query} onChange={(query) => setFilter((f) => ({ ...f, query }))} placeholder="Search name, email or unit" label="Search people" />
              <FilterSelect label="Account type" value={filter.kind} onChange={(kind) => setFilter((f) => ({ ...f, kind: kind as PeopleFilter['kind'] }))} options={KIND_OPTIONS} />
              <FilterSelect label="Scope" value={filter.scope} onChange={(scope) => setFilter((f) => ({ ...f, scope }))} options={scopeOptions(units.data ?? [])} sx={{ minWidth: 240 }} />
            </>
          }
          empty={<EmptyState icon="solar:users-group-rounded-line-duotone" title="No one matches">Try a different name, account type or scope.</EmptyState>}
        />
      )}
    </PageContainer>
  );
};

export default PeoplePage;
