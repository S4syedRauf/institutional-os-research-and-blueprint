/**
 * OrgStructurePage — the organisation tree (group › institution › campus › unit).
 * ----------------------------------------------------------------------------
 * Spike source: modules/mui-trees/components/TreePrimitives.tsx (treeSx row
 * styling, TreeNodes recursion, ParentCard demo frame) and
 * modules/mui-trees/pages/SimpleTreeSelectionPage.tsx (controlled selection).
 * Why it matters: every row in the database carries an ltree path, and a role
 * granted at a node reaches that node and everything below it (ADR-0002).
 * The right-hand panel shows exactly that reach for the selected node.
 * Customise: TREE_ROW_HEIGHT; labels/tones in components/ios/labels.ts.
 */
import { useMemo, useState } from 'react';
import { Box, Divider, Grid, Stack, Typography, type SxProps, type Theme } from '@mui/material';
import { SimpleTreeView } from '@mui/x-tree-view/SimpleTreeView';
import { TreeItem } from '@mui/x-tree-view/TreeItem';
import { Breadcrumb, ChildCard, PageContainer, ParentCard } from '@/components/shared';
import { IconTile, LoadingRows, PathChip, PersonCell, TonePill } from '@/components/ios';
import { ORG_KIND, ROLE } from '@/components/ios/labels';
import { useResource } from '@/data-access/api';
import type { OrgUnit } from '@/data-access/types';

const TREE_ROW_HEIGHT = 32; // Spike TreePrimitives uses 24px demo rows; 32px for a working tree with icons.

/* Spike TreePrimitives.treeSx with a taller row. */
const treeSx: SxProps<Theme> = {
  width: '100%',
  '& .MuiTreeItem-content': {
    minHeight: TREE_ROW_HEIGHT,
    py: 0,
    borderRadius: 2,
    '&.Mui-focused': { bgcolor: 'action.hover' },
    '&.Mui-selected': { bgcolor: 'primary.light', '&:hover': { bgcolor: 'primary.light' } },
    '&:hover': { bgcolor: 'action.hover' },
  },
  '& .MuiTreeItem-label': { py: 0, lineHeight: `${TREE_ROW_HEIGHT}px`, fontSize: '0.875rem', color: 'text.primary' },
  '& .MuiTreeItem-iconContainer': { width: 20, color: 'text.primary' },
  '& .MuiTreeItem-groupTransition': { marginInlineStart: 2, paddingInlineStart: 1.5, borderInlineStart: '1px dashed', borderColor: 'divider' },
};

const NodeLabel = ({ unit }: { unit: OrgUnit }) => (
  <Stack direction="row" alignItems="center" spacing={1} sx={{ height: TREE_ROW_HEIGHT }}>
    <IconTile icon={ORG_KIND[unit.kind].icon} tone={ORG_KIND[unit.kind].tone} size={24} />
    <Typography component="span" sx={{ fontSize: '0.875rem' }}>{unit.name}</Typography>
  </Stack>
);

const Nodes = ({ units, parentId }: { units: OrgUnit[]; parentId: string | null }) => (
  <>
    {units
      .filter((u) => u.parentId === parentId)
      .map((u) => (
        <TreeItem key={u.id} itemId={u.id} label={<NodeLabel unit={u} />}>
          {units.some((c) => c.parentId === u.id) ? <Nodes units={units} parentId={u.id} /> : null}
        </TreeItem>
      ))}
  </>
);

const under = (path: string, scope: string) => path === scope || path.startsWith(`${scope}.`);

const OrgStructurePage = () => {
  const units = useResource((a) => a.orgUnits());
  const people = useResource((a) => a.people());
  const grants = useResource((a) => a.grants());
  const accounts = useResource((a) => a.accounts());
  const [selected, setSelected] = useState<string | null>(null);

  const unit = useMemo(() => units.data?.find((u) => u.id === (selected ?? units.data?.[0]?.id)), [units.data, selected]);
  const ready = units.data && people.data && grants.data && accounts.data;
  const unitList = units.data ?? [];

  const detail = useMemo(() => {
    if (!unit || !people.data || !grants.data || !accounts.data) return null;
    const inScope = people.data.filter((p) => under(p.orgPath, unit.path));
    // Grants that REACH this node: granted here or at an ancestor.
    const reaching = grants.data
      .filter((g) => under(unit.path, g.scopePath))
      .map((g) => {
        const acc = accounts.data!.find((a) => a.id === g.accountId);
        return { grant: g, person: people.data!.find((p) => p.id === acc?.personId) };
      });
    return { inScope, reaching, children: (units.data ?? []).filter((u) => u.parentId === unit.id) };
  }, [unit, people.data, grants.data, accounts.data, units.data]);

  return (
    <PageContainer title="Organisation Structure" description="Group, institutions, campuses and units">
      <Breadcrumb title="Organisation Structure" items={[{ to: '/', title: 'Home' }, { title: 'Structure' }]} />
      {!ready ? (
        <ParentCard title="Organisation tree"><LoadingRows /></ParentCard>
      ) : (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 5 }}>
            <ParentCard title="Organisation tree" action={<TonePill tone="primary">{unitList.length} nodes</TonePill>}>
              <SimpleTreeView
                aria-label="Organisation tree"
                defaultExpandedItems={unitList.filter((u) => u.kind !== 'unit').map((u) => u.id)}
                selectedItems={unit?.id ?? null}
                onSelectedItemsChange={(_, id) => setSelected(id)}
                sx={treeSx}
              >
                <Nodes units={unitList} parentId={null} />
              </SimpleTreeView>
            </ParentCard>
          </Grid>
          <Grid size={{ xs: 12, md: 7 }}>
            {unit && detail && (
              <ParentCard title={unit.name} action={<TonePill tone={ORG_KIND[unit.kind].tone}>{ORG_KIND[unit.kind].label}</TonePill>}>
                <Grid container spacing={2.5}>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <ChildCard>
                      <Typography variant="body2" color="text.secondary">Path</Typography>
                      <Box sx={{ mt: 0.75 }}><PathChip path={unit.path} /></Box>
                    </ChildCard>
                  </Grid>
                  <Grid size={{ xs: 6, sm: 4 }}>
                    <ChildCard>
                      <Typography variant="body2" color="text.secondary">People in scope</Typography>
                      <Typography variant="h4" sx={{ mt: 0.5 }}>{detail.inScope.length}</Typography>
                    </ChildCard>
                  </Grid>
                  <Grid size={{ xs: 6, sm: 4 }}>
                    <ChildCard>
                      <Typography variant="body2" color="text.secondary">Direct children</Typography>
                      <Typography variant="h4" sx={{ mt: 0.5 }}>{detail.children.length}</Typography>
                    </ChildCard>
                  </Grid>
                  <Grid size={12}>
                    <ChildCard title="Roles that reach this node">
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                        A role granted at a node applies to that node and everything beneath it. Nothing reaches upwards.
                      </Typography>
                      <Stack divider={<Divider flexItem />}>
                        {detail.reaching.map(({ grant, person }) => (
                          <Stack key={grant.id} direction="row" alignItems="center" justifyContent="space-between" spacing={2} sx={{ py: 1.25 }}>
                            {person ? <PersonCell given={person.givenName} family={person.familyName} secondary={person.email} /> : <Typography variant="body2">Unlinked account</Typography>}
                            <Stack direction="row" spacing={1} alignItems="center">
                              <TonePill tone={ROLE[grant.role].tone}>{ROLE[grant.role].label}</TonePill>
                              <PathChip path={grant.scopePath} />
                            </Stack>
                          </Stack>
                        ))}
                      </Stack>
                    </ChildCard>
                  </Grid>
                </Grid>
              </ParentCard>
            )}
          </Grid>
        </Grid>
      )}
    </PageContainer>
  );
};

export default OrgStructurePage;
