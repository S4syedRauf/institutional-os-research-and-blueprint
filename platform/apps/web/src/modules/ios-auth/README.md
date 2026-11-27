# Module: ios-auth — Sign in

Institution sign-in: email-based institution discovery, then the institution's own OIDC identity provider. No passwords are stored.

## Pages

| Route | Page file | Layout |
|---|---|---|
| `/auth/sign-in` | `pages/SignInPage.tsx` | blank |

## Spike Admin patterns reused

modules/auth (AuthShell canvas + blobs + card, AuthPages LoginPage auth1 two-column composition, LoginForm field/button metrics). Shared institution-os blocks come from `src/components/ios` (each one names its Spike source in its header comment). See `apps/web/SPIKE-PROVENANCE.md`.

## Data

Pages read data only through `useResource((api) => …)` from `src/data-access/api.ts`. Today that is the demo adapter (`createMockApi`). The HTTP adapter for `apps/api` (tasks/todo.md T4) replaces it with no page changes.

## Images

- `ios-auth.signin.hero`: Laptop with a green check shield and a key (original institution-os art) → `public/images/ios-auth/signin-hero.svg`

## Rules (Spike AGENT_GUIDE §3)

Colours come from theme palette keys only. Icons come only from `@/icons`, with Solar names as string literals. Images go only through `<ImageSlot id>`. Every file has a header comment. Pages must work in light, dark and RTL.
