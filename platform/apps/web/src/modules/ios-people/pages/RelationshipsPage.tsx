/**
 * RelationshipsPage — who is linked to whom (guardian, teacher, warden …).
 * ----------------------------------------------------------------------------
 * Spike source: modules/react-tables (Filter table) via components/ios
 * DataTable; MUI Alert as themed by Spike (ui-components-a Alert page) for
 * the explainer; PageContainer + Breadcrumb frame.
 * Why it matters (ADR-0005, authz/model.fga): record-level access follows
 * relationships, not roles. A guardian can open a learner only while a
 * current `guardian_of` link exists; ending the link removes access at once.
 * Every link records its provenance (admission form, timetable, hostel …).
 * Customise: columns below; filters in ../data/filters.ts.
 */
import { useMemo, useState } from 'react';
import { Alert, Stack, Typography } from '@mui/material';
import { createColumnHelper } from '@tanstack/react-table';
import { Breadcrumb, PageContainer } from '@/components/shared';
import { EmptyState, ErrorState, LoadingRows, Ltr, PersonCell, TonePill } from '@/components/ios';
import { DataTable } from '@/components/ios/DataTable';
import { FilterSelect, SearchField } from '@/components/ios/Toolbar';
import { RELATION, formatDate } from '@/components/ios/labels';
import { SolarIcon } from '@/icons';
import { useResource } from '@/data-access/api';
import type { RelationName } from '@/data-access/types';
import { filterRelationships, isCurrent, joinRelationships, type RelationshipRow } from '../data/filters';

const PROVENANCE: Record<string, string> = {
  admission_form: 'Admission form',
  timetable: 'Timetable',
  hostel_allocation: 'Hostel allocation',
  manual: 'Entered by staff',
};

const Party = ({ p }: { p: RelationshipRow['subject'] }) =>
  p ? <PersonCell given={p.givenName} family={p.familyName} secondary={p.orgName} /> : <Typography color="text.secondary">Unknown person</Typography>;

const col = createColumnHelper<RelationshipRow>();
const columns = [
  col.accessor((r) => (r.subject ? `${r.subject.givenName} ${r.subject.familyName}` : ''), { id: 'subject', header: 'Person', meta: { width: '28%' }, cell: ({ row }) => <Party p={row.original.subject} /> }),
  col.accessor('relation', {
    header: 'Relationship',
    meta: { width: '16%' },
    cell: ({ getValue }) => <TonePill tone={RELATION[getValue()].tone}>{RELATION[getValue()].label}</TonePill>,
  }),
  col.accessor((r) => (r.object ? `${r.object.givenName} ${r.object.familyName}` : ''), { id: 'object', header: 'Linked to', meta: { width: '28%' }, cell: ({ row }) => <Party p={row.original.object} /> }),
  col.accessor('validFrom', {
    header: 'Valid',
    meta: { width: '16%' },
    cell: ({ row }) => {
      const r = row.original;
      const current = isCurrent(r.validFrom, r.validTo);
      return (
        <Stack spacing={0.5} alignItems="flex-start">
          <Typography sx={{ fontSize: '0.875rem', whiteSpace: 'nowrap' }}><Ltr>{formatDate(r.validFrom)} – {r.validTo ? formatDate(r.validTo) : 'ongoing'}</Ltr></Typography>
          <TonePill tone={current ? 'success' : 'secondary'}>{current ? 'Current' : 'Ended'}</TonePill>
        </Stack>
      );
    },
  }),
  col.accessor('provenance', {
    header: 'Source',
    meta: { width: '12%' },
    cell: ({ getValue }) => <Typography color="text.secondary" sx={{ fontSize: '0.75rem' }}>{PROVENANCE[getValue()] ?? getValue()}</Typography>,
  }),
];

const RELATION_OPTIONS = [
  { value: 'all', label: 'All relationships' },
  ...(Object.keys(RELATION) as RelationName[]).map((k) => ({ value: k, label: RELATION[k].label })),
];

const RelationshipsPage = () => {
  const rels = useResource((api) => api.relationships());
  const people = useResource((api) => api.people());
  const [query, setQuery] = useState('');
  const [relation, setRelation] = useState<RelationName | 'all'>('all');
  const joined = useMemo(() => joinRelationships(rels.data ?? [], people.data ?? []), [rels.data, people.data]);
  const rows = useMemo(() => filterRelationships(joined, { query, relation }), [joined, query, relation]);
  const error = rels.error ?? people.error;

  return (
    <PageContainer title="Relationships" description="Guardian, teacher, warden and mentor links that drive record-level access">
      <Breadcrumb title="Relationships" items={[{ to: '/', title: 'Home' }, { title: 'Organisation' }, { title: 'Relationships' }]} />
      <Alert severity="info" icon={<SolarIcon icon="solar:link-round-line-duotone" size={22} />} sx={{ mb: 3 }}>
        Access to an individual learner follows these links, not job titles. A guardian sees only the children linked here, and ending a link removes that access immediately, with no role change needed.
      </Alert>
      {error ? (
        <ErrorState error={error} />
      ) : rels.loading || people.loading ? (
        <LoadingRows rows={8} />
      ) : (
        <DataTable
          title="Relationship register"
          subtitle={`${joined.length} links across the trust`}
          data={rows}
          columns={columns}
          getRowId={(r) => r.id}
          toolbar={
            <>
              <SearchField value={query} onChange={setQuery} placeholder="Search a person or source" label="Search relationships" />
              <FilterSelect label="Relationship type" value={relation} onChange={(v) => setRelation(v as RelationName | 'all')} options={RELATION_OPTIONS} />
            </>
          }
          empty={<EmptyState icon="solar:link-round-line-duotone" title="No relationships match">Try another person or relationship type.</EmptyState>}
        />
      )}
    </PageContainer>
  );
};

export default RelationshipsPage;
