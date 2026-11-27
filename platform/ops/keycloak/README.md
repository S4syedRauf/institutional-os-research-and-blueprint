# Dev identity provider (Keycloak)

`realm-export.json` is imported by Keycloak at start-up (`start-dev --import-realm`, see `compose.yaml`, T-1.2).

| Item | Value |
|---|---|
| Realm | `ios` (issuer in compose: `http://idp.localhost:8081/realms/ios`) |
| Client | `ios-web` — **public**, authorisation code + PKCE S256, no secret, direct-access grants off |
| API audience | an audience mapper adds `institution-os` to the access token (matches `tenant_idp.audience`) |
| Fixture user | `dev.admin` / `dev-only-password`, fixed id `6f1b7d3e-2a44-4c1e-9a55-0d1e5b7c9a01` |

**Development and CI only.** The fixture password is public on purpose and the realm uses plain http on a loopback host. Never import this realm into a production Keycloak; a real institution registers its own IdP in `tenant_idp`.
`ops/dev-seed.sql` links the fixture user to a synthetic tenant and a `group_admin` grant (idempotent).
`*.localhost` resolves to loopback in browsers, so the same issuer URL works for the browser and (via `extra_hosts: host-gateway`) for the API container.
