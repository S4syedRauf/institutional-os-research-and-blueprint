/**
 * AuditLedgerPage — the tenant's append-only, hash-chained audit ledger.
 * ----------------------------------------------------------------------------
 * Spike source: react-tables Filter/Pagination tables (components/ios
 * DataTable), StatusChip recipe (TonePill), ParentCard/ChildCard frame from
 * components/shared, MUI Alert + Button as themed by Spike.
 * Why it matters (ADR-0006, db/migrations/0003_audit.sql, success criterion SC6): each
 * event stores the SHA-256 of its predecessor, so editing or deleting any
 * past row breaks every later link. "Verify chain" recomputes the chain and
 * names the first broken sequence number. Restricted reads always carry a
 * purpose and are highlighted.
 * Customise: columns below; families and tones in ../data/audit.ts.
 */
import { useMemo, useState } from 'react';
import { Alert, Box, Button, CircularProgress, Grid, Stack, Tooltip, Typography } from '@mui/material';
import { createColumnHelper } from '@tanstack/react-table';
import { Breadcrumb, ChildCard, PageContainer, ParentCard } from '@/components/shared';
import { EmptyState, ErrorState, IconTile, LoadingRows, Ltr, TonePill } from '@/components/ios';
import { DataTable } from '@/components/ios/DataTable';
import { FilterSelect, SearchField } from '@/components/ios/Toolbar';
import { formatDateTime } from '@/components/ios/labels';
import { SolarIcon } from '@/icons';
import { useApi, useResource } from '@/data-access/api';
import type { ChainVerification } from '@/data-access/types';
import { FAMILY, actorName, familyOf, filterEvents, isSensitive, shortHash, type EventRow } from '../data/audit';

const mono = { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '0.75rem' };

const col = createColumnHelper<EventRow>();
const columns = [
  col.accessor('seq', { header: '#', meta: { width: 56 }, cell: ({ getValue }) => <Typography sx={{ fontSize: '0.875rem', fontWeight: 600 }}>{getValue()}</Typography> }),
  col.accessor('occurredAt', { header: 'When', meta: { width: 160 }, cell: ({ getValue }) => <Typography sx={{ fontSize: '0.875rem', whiteSpace: 'nowrap' }}><Ltr>{formatDateTime(getValue())}</Ltr></Typography> }),
  col.accessor('actor', { header: 'Actor', meta: { width: 150 }, cell: ({ getValue }) => <Typography sx={{ fontSize: '0.875rem' }}>{getValue()}</Typography> }),
  col.accessor('action', {
    header: 'Action',
    meta: { width: 230 },
    cell: ({ row }) => {
      const e = row.original;
      const fam = familyOf(e.action);
      return (
        <Stack spacing={0.5} alignItems="flex-start">
          <TonePill tone={isSensitive(e) ? 'error' : fam.tone}>{isSensitive(e) ? 'Restricted read' : fam.label}</TonePill>
          <Box component="code" sx={{ ...mono, color: 'text.secondary' }}>{e.action}</Box>
        </Stack>
      );
    },
  }),
  col.accessor((e) => `${e.objectType} ${e.objectId ?? ''}`, {
    id: 'object',
    header: 'Object',
    cell: ({ row }) => (
      <Stack spacing={0.25}>
        <Typography sx={{ fontSize: '0.875rem' }}>{row.original.objectId ?? '—'}</Typography>
        <Typography color="text.secondary" sx={{ fontSize: '0.75rem' }}>{row.original.objectType}</Typography>
      </Stack>
    ),
  }),
  col.accessor((e) => e.purpose ?? '', {
    id: 'purpose',
    header: 'Purpose',
    meta: { width: 170 },
    cell: ({ row }) => (row.original.purpose ? <TonePill tone="secondary">{row.original.purpose.replace(/_/g, ' ')}</TonePill> : <Typography color="text.secondary" sx={{ fontSize: '0.75rem' }}>—</Typography>),
  }),
  col.accessor('hash', {
    header: 'Hash link',
    enableSorting: false,
    meta: { width: 150 },
    cell: ({ row }) => (
      <Tooltip title={<Box sx={{ ...mono, wordBreak: 'break-all' }}>prev: {row.original.prevHash ?? 'none (first event)'}<br />hash: {row.original.hash}</Box>}>
        <Box component="code" sx={{ ...mono, color: 'text.secondary', whiteSpace: 'nowrap' }}>{shortHash(row.original.hash)}</Box>
      </Tooltip>
    ),
  }),
];

const FAMILY_OPTIONS = [{ value: 'all', label: 'All events' }, ...Object.entries(FAMILY).map(([value, f]) => ({ value, label: f.label }))];

const Proof = ({ icon, title, children }: { icon: `solar:${string}`; title: string; children: string }) => (
  <Stack direction="row" spacing={1.5} alignItems="flex-start">
    <IconTile icon={icon} tone="primary" />
    <Box>
      <Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>{title}</Typography>
      <Typography color="text.secondary" sx={{ fontSize: '0.8125rem' }}>{children}</Typography>
    </Box>
  </Stack>
);

const AuditLedgerPage = () => {
  const api = useApi();
  const events = useResource((a) => a.auditEvents());
  const accounts = useResource((a) => a.accounts());
  const people = useResource((a) => a.people());
  const [query, setQuery] = useState('');
  const [family, setFamily] = useState('all');
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<ChainVerification | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const joined = useMemo<EventRow[]>(
    () => (events.data ?? []).map((e) => ({ ...e, actor: actorName(e.actorId, accounts.data ?? [], people.data ?? []) })),
    [events.data, accounts.data, people.data],
  );
  const rows = useMemo(() => filterEvents(joined, { query, family }), [joined, query, family]);
  const error = events.error ?? accounts.error ?? people.error;

  const verify = async () => {
    setVerifying(true);
    setVerifyError(null);
    try {
      setResult(await api.verifyAuditChain());
    } catch (e) {
      setVerifyError(e instanceof Error ? e.message : String(e));
    } finally {
      setVerifying(false);
    }
  };

  return (
    <PageContainer title="Audit Ledger" description="Append-only, hash-chained record of every sensitive action">
      <Breadcrumb title="Audit Ledger" items={[{ to: '/', title: 'Home' }, { title: 'Trust & Security' }, { title: 'Audit Ledger' }]} />
      <Stack spacing="20px">
        <ParentCard
          title="Chain integrity"
          action={
            <Button variant="contained" onClick={verify} disabled={verifying} startIcon={verifying ? <CircularProgress size={16} color="inherit" /> : <SolarIcon icon="solar:verified-check-line-duotone" size={18} />}>
              {verifying ? 'Verifying…' : 'Verify chain'}
            </Button>
          }
        >
          <Stack spacing={2.5}>
            {result && (
              <Alert severity={result.ok ? 'success' : 'error'} role="status">
                {result.ok
                  ? `Chain intact: all ${result.checked} events re-hashed and every link matches (checked ${formatDateTime(result.verifiedAt)}).`
                  : `Chain broken at event #${result.brokenAtSeq}: ${result.checked} earlier events verify, but this one does not match its recorded hash or link. Treat the ledger from #${result.brokenAtSeq} onwards as tampered.`}
              </Alert>
            )}
            {verifyError && <Alert severity="error">Verification could not run: {verifyError}</Alert>}
            <Grid container spacing={2.5}>
              <Grid size={{ xs: 12, md: 4 }}>
                <ChildCard><Proof icon="solar:hashtag-line-duotone" title="Every event is hashed">SHA-256 over the event and the previous event&apos;s hash.</Proof></ChildCard>
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <ChildCard><Proof icon="solar:lock-keyhole-minimalistic-line-duotone" title="Append-only">The database rejects UPDATE and DELETE on the ledger, even for admins.</Proof></ChildCard>
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <ChildCard><Proof icon="solar:shield-warning-line-duotone" title="Tampering is located">Verification names the first event whose hash or link breaks.</Proof></ChildCard>
              </Grid>
            </Grid>
          </Stack>
        </ParentCard>
        {error ? (
          <ErrorState error={error} />
        ) : events.loading || accounts.loading || people.loading ? (
          <LoadingRows rows={8} />
        ) : (
          <DataTable
            title="Events"
            subtitle="Newest first. Hover a hash to see its link to the previous event"
            data={rows}
            columns={columns}
            minWidth={1080}
            getRowId={(e) => String(e.seq)}
            initialSorting={[{ id: 'seq', desc: true }]}
            toolbar={
              <>
                <SearchField value={query} onChange={setQuery} placeholder="Search action, object, actor or purpose" label="Search events" sx={{ width: { xs: '100%', sm: 340 } }} />
                <FilterSelect label="Event type" value={family} onChange={setFamily} options={FAMILY_OPTIONS} />
              </>
            }
            empty={<EmptyState icon="solar:history-line-duotone" title="No events match">Try another search or event type.</EmptyState>}
          />
        )}
      </Stack>
    </PageContainer>
  );
};

export default AuditLedgerPage;
