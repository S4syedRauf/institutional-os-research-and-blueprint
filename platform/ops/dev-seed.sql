-- ops/dev-seed.sql — DEVELOPMENT / CI ONLY. Synthetic data; never run against a real institution's database.
-- Registers the dev Keycloak realm as a tenant's identity provider and links the one fixture user
-- (ops/keycloak/realm-export.json, id 6f1b7d3e-...) to a group_admin account. Idempotent.
-- Run as the owner role:  psql "$OWNER_URL" -v ON_ERROR_STOP=1 -f ops/dev-seed.sql
begin;

insert into tenant (id, slug, name)
values ('00000000-0000-4000-8000-0000000000d1', 'dev', 'Dev Academy Group (synthetic)')
on conflict (id) do nothing;

insert into tenant_idp (tenant_id, issuer, audience)
values ('00000000-0000-4000-8000-0000000000d1', 'http://idp.localhost:8081/realms/ios', 'institution-os')
on conflict do nothing;

insert into org_unit (tenant_id, kind, name, path)
select '00000000-0000-4000-8000-0000000000d1', v.kind::org_kind, v.name, v.path::ltree
from (values ('group', 'Dev Academy Group', 'grp'),
             ('institution', 'Dev Academy', 'grp.inst'),
             ('campus', 'Dev Campus', 'grp.inst.c1')) as v(kind, name, path)
where not exists (select 1 from org_unit o where o.tenant_id = '00000000-0000-4000-8000-0000000000d1' and o.path = v.path::ltree);

insert into person (id, tenant_id, org_path, given_name, family_name)
values ('00000000-0000-4000-8000-0000000000d2', '00000000-0000-4000-8000-0000000000d1', 'grp', 'Dev', 'Admin')
on conflict (id) do nothing;

insert into account (id, tenant_id, issuer, subject, kind, person_id)
values ('00000000-0000-4000-8000-0000000000d3', '00000000-0000-4000-8000-0000000000d1',
        'http://idp.localhost:8081/realms/ios', '6f1b7d3e-2a44-4c1e-9a55-0d1e5b7c9a01', 'staff',
        '00000000-0000-4000-8000-0000000000d2')
on conflict (id) do nothing;

insert into role_grant (id, tenant_id, account_id, role, scope_path)
values ('00000000-0000-4000-8000-0000000000d4', '00000000-0000-4000-8000-0000000000d1',
        '00000000-0000-4000-8000-0000000000d3', 'group_admin', 'grp')
on conflict (id) do nothing;

commit;
