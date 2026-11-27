# Deploying institution-os with Coolify (T-1.2)

**Status, stated plainly:** `docker-compose.yaml` here is validated with `docker compose config` in CI
(job `compose-e2e`, step "Coolify compose parses"). It has **not** been deployed to a real Coolify
instance by this project yet. The images it builds are the same two Dockerfile targets that the
`compose-e2e` job starts and probes end to end, so the application layer is proven; the Coolify wiring
(domains, TLS, secrets UI) is not.

## Steps

1. Create a **Docker Compose** resource in Coolify from this repository; set *Base directory* to
   `platform/ops/coolify` and the compose file to `docker-compose.yaml`.
2. Paste the variables from `.env.example` into the resource's environment, with real secrets. Compose refuses to
   start while any `:?` variable is missing.
3. Attach domains: `web` → port 8080 (your `WEB_ORIGIN`), `api` → port 3000 (your `API_ORIGIN`). Terminate TLS in
   Coolify's proxy. Both origins must be `https`; the web client refuses a non-https IdP unless it is loopback.
4. Register your institution's IdP for its tenant (`tenant_idp`: issuer + audience `institution-os`) and create the
   public client `ios-web` (authorisation code + PKCE S256, redirect URI `${WEB_ORIGIN}/auth/callback`).
   Keycloak is **not** part of this compose file on purpose: use your own IdP, or run Keycloak with its own
   hardening. `ops/keycloak/realm-export.json` is a development fixture and must never be imported into production.
5. Deploy. Order is enforced: `postgres` healthy → `migrate` exits 0 → `api` starts. `GET /health/ready` on the API
   returns 200 only when the database answers and every migration shipped in the image is applied with the
   checksum shipped in the image.

## What a failed deploy looks like

- `migrate` exits 1 with `MIGRATION FAILED [checksum_mismatch|out_of_order|missing_file|bad_numbering|locked|failed]`:
  the API container is never started; the previous release keeps serving.
- API up but `/health/ready` is 503: database unreachable, or migrations pending/mismatched (the reason is in the
  API log, not in the response).

## Not covered here

Backups (see T-1.3 `ops/backup-restore-drill.sh`), the audit anchor (T-1.4), a secrets manager, image signing, and
horizontal scaling. The API is stateless; the database is a single Postgres container with a named volume.
