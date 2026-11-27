-- 0001 Roles and extensions (ADR-0002)
--
-- Three roles, least privilege:
--   ios_owner   NOLOGIN  owns every table. Tables use FORCE ROW LEVEL SECURITY,
--                        so even the owner is filtered.
--   ios_definer NOLOGIN  BYPASSRLS. Owns the few SECURITY DEFINER helper
--                        functions that must read authorisation tables
--                        (grants, relationships) to compute a caller's reach.
--                        Without it, RLS on those tables would recurse.
--   ios_app     LOGIN    the API's role. NOBYPASSRLS, owns nothing, DML only.
-- Requires a superuser (or a role with CREATEROLE + BYPASSRLS) to run.

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'ios_owner') then
    create role ios_owner nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'ios_definer') then
    create role ios_definer nologin bypassrls;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'ios_app') then
    create role ios_app login nobypassrls nosuperuser nocreatedb nocreaterole;
  end if;
end
$$;

create extension if not exists ltree;
create extension if not exists pgcrypto;
create extension if not exists btree_gist;

create schema if not exists app authorization ios_owner;
grant usage on schema app to ios_app, ios_definer;
grant usage on schema public to ios_app, ios_definer;

-- Request context. Set only with SET LOCAL inside a transaction by the API
-- (packages/db withTenant), so it can never outlive one request.
create or replace function app.tenant_id() returns uuid
  language sql stable as
$$ select nullif(current_setting('app.tenant_id', true), '')::uuid $$;

create or replace function app.account_id() returns uuid
  language sql stable as
$$ select nullif(current_setting('app.account_id', true), '')::uuid $$;

alter function app.tenant_id() owner to ios_owner;
alter function app.account_id() owner to ios_owner;
