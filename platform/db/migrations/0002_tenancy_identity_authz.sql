-- 0002 Tenancy, identity, authorisation and the minimal person record
-- (modules: tenancy, identity, authz, people — ADR-0002, ADR-0004, ADR-0005)
--
-- Isolation model:
--   1. tenant_id = app.tenant_id()                       (hard tenant wall)
--   2. org_path within the caller's reach                (group > institution > campus > unit)
--   3. or a live relationship tuple (guardian_of, ...)   (ReBAC, mirrors authz/model.fga)
-- Reach is computed INSIDE the database from role_grant for app.account_id(),
-- so a request cannot widen its own scope by sending a forged org path.

-- ---------------------------------------------------------------- tenancy
create table tenant (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
  name        text not null,
  created_at  timestamptz not null default now()
);

create type org_kind as enum ('group', 'institution', 'campus', 'unit');

create table org_unit (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references tenant(id),
  parent_id   uuid references org_unit(id),
  kind        org_kind not null,
  name        text not null,
  -- ltree label path, e.g. grp.inst_a.campus_1. Labels are [A-Za-z0-9_].
  path        ltree not null,
  created_at  timestamptz not null default now(),
  unique (tenant_id, path)
);
create index org_unit_path_gist on org_unit using gist (path);

-- ---------------------------------------------------------------- identity
-- Each tenant trusts one or more OIDC issuers (e.g. a Keycloak realm per group,
-- or the institution's own IdP when federated).
create table tenant_idp (
  tenant_id   uuid not null references tenant(id),
  issuer      text not null unique,
  audience    text not null,
  primary key (tenant_id, issuer)
);

create type account_kind as enum ('staff', 'guardian', 'student', 'support', 'service');

create table person (
  id             uuid primary key default gen_random_uuid(),
  tenant_id      uuid not null references tenant(id),
  -- home org unit path (where the person's record is administered)
  org_path       ltree not null,
  given_name     text not null,
  family_name    text not null default '',
  date_of_birth  date,                 -- classified 'restricted' (see 0005)
  created_at     timestamptz not null default now()
);
create index person_tenant_path on person using gist (org_path);

create table account (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references tenant(id),
  issuer      text not null,
  subject     text not null,          -- OIDC 'sub'
  kind        account_kind not null,
  person_id   uuid references person(id),
  disabled    boolean not null default false,
  created_at  timestamptz not null default now(),
  unique (issuer, subject)
);

-- ---------------------------------------------------------------- authz
create type role_name as enum (
  'group_admin', 'institution_admin', 'campus_admin', 'it_admin',
  'principal', 'bursar', 'teacher', 'office_staff', 'warden', 'auditor'
);

create table role_grant (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references tenant(id),
  account_id  uuid not null references account(id),
  role        role_name not null,
  scope_path  ltree not null,
  valid_from  timestamptz not null default now(),
  valid_to    timestamptz,
  created_at  timestamptz not null default now(),
  check (valid_to is null or valid_to > valid_from)
);
create index role_grant_account on role_grant (account_id);

create type relation_name as enum (
  'guardian_of', 'teacher_of', 'warden_of', 'mentor_of', 'designated_lead_for'
);

-- Relationship tuples: <subject person> <relation> <object person>.
create table relationship (
  id                 uuid primary key default gen_random_uuid(),
  tenant_id          uuid not null references tenant(id),
  subject_person_id  uuid not null references person(id),
  relation           relation_name not null,
  object_person_id   uuid not null references person(id),
  valid_from         timestamptz not null default now(),
  valid_to           timestamptz,
  provenance         text not null default 'manual',
  created_at         timestamptz not null default now(),
  check (subject_person_id <> object_person_id),
  check (valid_to is null or valid_to > valid_from)
);
create index relationship_subject on relationship (subject_person_id);

-- ---------------------------------------------------------------- reach helpers
-- SECURITY DEFINER, owned by ios_definer (BYPASSRLS) so they can read the
-- authorisation tables without recursing through their own policies.
-- They only ever return data about the CURRENT account in the CURRENT tenant.

create or replace function app.reach() returns ltree[]
  language sql stable security definer set search_path = public, app as
$$
  select coalesce(array_agg(g.scope_path), '{}')
  from role_grant g
  join account a on a.id = g.account_id
  where g.account_id = app.account_id()
    and g.tenant_id  = app.tenant_id()
    and a.tenant_id  = app.tenant_id()
    and not a.disabled
    and g.valid_from <= now()
    and (g.valid_to is null or g.valid_to > now())
$$;

create or replace function app.admin_reach() returns ltree[]
  language sql stable security definer set search_path = public, app as
$$
  select coalesce(array_agg(g.scope_path), '{}')
  from role_grant g
  join account a on a.id = g.account_id
  where g.account_id = app.account_id()
    and g.tenant_id  = app.tenant_id()
    and a.tenant_id  = app.tenant_id()
    and not a.disabled
    and g.role in ('group_admin', 'institution_admin', 'campus_admin', 'it_admin')
    and g.valid_from <= now()
    and (g.valid_to is null or g.valid_to > now())
$$;

-- Persons the current account is related to as subject (e.g. my children).
create or replace function app.related_persons(rel relation_name) returns uuid[]
  language sql stable security definer set search_path = public, app as
$$
  select coalesce(array_agg(r.object_person_id), '{}')
  from relationship r
  join account a on a.person_id = r.subject_person_id
  where a.id = app.account_id()
    and a.tenant_id = app.tenant_id()
    and not a.disabled
    and r.tenant_id = app.tenant_id()
    and r.relation = rel
    and r.valid_from <= now()
    and (r.valid_to is null or r.valid_to > now())
$$;

-- Login-time lookup: (issuer, sub) -> account. The only cross-tenant read in
-- the system; returns at most one row and nothing else.
create or replace function app.resolve_account(p_issuer text, p_subject text)
  returns table (tenant_id uuid, account_id uuid, kind account_kind)
  language sql stable security definer set search_path = public, app as
$$
  select a.tenant_id, a.id, a.kind
  from account a
  join tenant_idp i on i.tenant_id = a.tenant_id and i.issuer = a.issuer
  where a.issuer = p_issuer and a.subject = p_subject and not a.disabled
$$;

alter function app.reach() owner to ios_definer;
alter function app.admin_reach() owner to ios_definer;
alter function app.related_persons(relation_name) owner to ios_definer;
alter function app.resolve_account(text, text) owner to ios_definer;
revoke all on function app.reach(), app.admin_reach(), app.related_persons(relation_name),
  app.resolve_account(text, text) from public;
grant execute on function app.reach(), app.admin_reach(), app.related_persons(relation_name),
  app.resolve_account(text, text), app.tenant_id(), app.account_id() to ios_app;

-- ---------------------------------------------------------------- ownership + grants
alter table tenant owner to ios_owner;
alter table org_unit owner to ios_owner;
alter table tenant_idp owner to ios_owner;
alter table person owner to ios_owner;
alter table account owner to ios_owner;
alter table role_grant owner to ios_owner;
alter table relationship owner to ios_owner;

grant select on tenant, tenant_idp to ios_app;
grant select, insert, update on org_unit, person, account, role_grant, relationship to ios_app;
grant select on role_grant, relationship, account, tenant_idp to ios_definer;

-- ---------------------------------------------------------------- RLS
alter table tenant       enable row level security;
alter table org_unit     enable row level security;
alter table tenant_idp   enable row level security;
alter table person       enable row level security;
alter table account      enable row level security;
alter table role_grant   enable row level security;
alter table relationship enable row level security;
alter table tenant       force row level security;
alter table org_unit     force row level security;
alter table tenant_idp   force row level security;
alter table person       force row level security;
alter table account      force row level security;
alter table role_grant   force row level security;
alter table relationship force row level security;

create policy tenant_self on tenant for select
  using (id = app.tenant_id());

create policy tenant_idp_self on tenant_idp for select
  using (tenant_id = app.tenant_id());

-- Org units: visible if inside my reach, or an ancestor of something in my
-- reach (so breadcrumbs work). Writable only inside admin reach.
create policy org_unit_read on org_unit for select
  using (tenant_id = app.tenant_id()
         and ((select app.reach()) @> path or (select app.reach()) <@ path));
create policy org_unit_insert on org_unit for insert
  with check (tenant_id = app.tenant_id() and (select app.admin_reach()) @> path);
create policy org_unit_update on org_unit for update
  using (tenant_id = app.tenant_id() and (select app.admin_reach()) @> path)
  with check (tenant_id = app.tenant_id() and (select app.admin_reach()) @> path);

-- Persons: org reach, OR a live relationship (guardian_of / teacher_of /
-- warden_of), OR myself.
create policy person_read on person for select
  using (tenant_id = app.tenant_id()
         and ((select app.reach()) @> org_path
              or id = any ((select app.related_persons('guardian_of'))::uuid[])
              or id = any ((select app.related_persons('teacher_of'))::uuid[])
              or id = any ((select app.related_persons('warden_of'))::uuid[])
              or id = (select a.person_id from account a where a.id = app.account_id())));
create policy person_insert on person for insert
  with check (tenant_id = app.tenant_id() and (select app.reach()) @> org_path);
create policy person_update on person for update
  using (tenant_id = app.tenant_id() and (select app.reach()) @> org_path)
  with check (tenant_id = app.tenant_id() and (select app.reach()) @> org_path);

-- Accounts: my own, plus accounts whose grants fall inside my admin reach.
create policy account_read on account for select
  using (tenant_id = app.tenant_id()
         and (id = app.account_id()
              or exists (select 1 from role_grant g
                         where g.account_id = account.id
                           and (select app.admin_reach()) @> g.scope_path)));
create policy account_write on account for insert
  with check (tenant_id = app.tenant_id() and cardinality((select app.admin_reach())) > 0);
create policy account_update on account for update
  using (tenant_id = app.tenant_id() and cardinality((select app.admin_reach())) > 0)
  with check (tenant_id = app.tenant_id());

-- Grants: my own, or inside my admin reach. An admin can only grant at or
-- below their own scope (no privilege escalation upwards).
create policy role_grant_read on role_grant for select
  using (tenant_id = app.tenant_id()
         and (account_id = app.account_id() or (select app.admin_reach()) @> scope_path));
create policy role_grant_insert on role_grant for insert
  with check (tenant_id = app.tenant_id() and (select app.admin_reach()) @> scope_path);
create policy role_grant_update on role_grant for update
  using (tenant_id = app.tenant_id() and (select app.admin_reach()) @> scope_path)
  with check (tenant_id = app.tenant_id() and (select app.admin_reach()) @> scope_path);

-- Relationships: visible/writable when the OBJECT person is inside my reach,
-- or I am the subject.
create policy relationship_read on relationship for select
  using (tenant_id = app.tenant_id()
         and (exists (select 1 from person p where p.id = relationship.object_person_id)
              or subject_person_id = (select a.person_id from account a where a.id = app.account_id())));
create policy relationship_insert on relationship for insert
  with check (tenant_id = app.tenant_id()
              and exists (select 1 from person p
                          where p.id = relationship.object_person_id
                            and (select app.reach()) @> p.org_path));
create policy relationship_update on relationship for update
  using (tenant_id = app.tenant_id()
         and exists (select 1 from person p
                     where p.id = relationship.object_person_id
                       and (select app.reach()) @> p.org_path))
  with check (tenant_id = app.tenant_id());
