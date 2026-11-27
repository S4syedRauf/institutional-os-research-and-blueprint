# Module: ios-org — Organisation structure

The organisation tree (group › institution › campus › unit). Selecting a node shows its ltree path, the people inside it and every role grant that reaches it.

## Pages

| Route | Page file | Layout |
|---|---|---|
| `/org/structure` | `pages/OrgStructurePage.tsx` | full |

## Spike Admin patterns reused

modules/mui-trees (TreePrimitives treeSx + recursion, SimpleTreeSelectionPage controlled selection), components/shared ParentCard/ChildCard. Shared institution-os blocks come from `src/components/ios` (each one names its Spike source in its header comment). See `apps/web/SPIKE-PROVENANCE.md`.

## Data

Pages read data only through `useResource((api) => …)` from `src/data-access/api.ts`. Today that is the demo adapter (`createMockApi`). The HTTP adapter for `apps/api` (tasks/todo.md T4) replaces it with no page changes.

## Images

- None. Icons come from `@/icons` (Solar) and avatars are initials (`components/ios` InitialsAvatar).

## Rules (Spike AGENT_GUIDE §3)

Colours come from theme palette keys only. Icons come only from `@/icons`, with Solar names as string literals. Images go only through `<ImageSlot id>`. Every file has a header comment. Pages must work in light, dark and RTL.
