# Module: ios-overview — Overview

Home dashboard for a group or institution admin: organisation shape, people mix, trust-spine progress and the latest audit events.

## Pages

| Route | Page file | Layout |
|---|---|---|
| `/` | `pages/OverviewPage.tsx` | full |

## Spike Admin patterns reused

modules/dashboards (DashboardPage card grid, WelcomeCard, OrderStat tiles, OrdersChart ApexCharts options from theme.palette). Shared institution-os blocks come from `src/components/ios` (each one names its Spike source in its header comment). See `apps/web/SPIKE-PROVENANCE.md`.

## Data

Pages read data only through `useResource((api) => …)` from `src/data-access/api.ts`. Today that is the demo adapter (`createMockApi`). The HTTP adapter for `apps/api` (tasks/todo.md T4) replaces it with no page changes.

## Images

- `ios-overview.welcome.illustration`: Flat campus buildings with a check-mark shield (original institution-os art) → `public/images/ios-overview/welcome.svg`

## Rules (Spike AGENT_GUIDE §3)

Colours come from theme palette keys only. Icons come only from `@/icons`, with Solar names as string literals. Images go only through `<ImageSlot id>`. Every file has a header comment. Pages must work in light, dark and RTL.
