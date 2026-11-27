-- 0013_schema_fingerprint_v2.sql — A3: the fingerprint must see who may become whom.
--
-- v1 (migration 0010) covered policies, function bodies, trigger definitions (with tgenabled), table privileges and
-- the attributes + memberships of `ios_*` roles. Three gaps, each a way to widen power without changing anything the
-- fingerprint looked at:
--
--   1. MEMBERSHIP OF A ROLE OUTSIDE THE `ios_*` PREFIX. `grant ios_anchor to some_new_role` changes who can call the
--      reconciliation functions, and v1's membership subquery only listed members whose name matched `ios\_%`.
--   2. FUNCTION EXECUTE GRANTS. `proacl` was never read, so `grant execute on app.authz_state_digest to ios_app`
--      — a second, unlogged read path over a whole tenant's authorization state — was invisible.
--   3. ROLE ATTRIBUTES OUTSIDE THE FOUR v1 PRINTED, and no explicit `pg_auth_members` row.
--
-- v2 keeps every v1 input and adds those. The version is NOT encoded in the digest string (the format stays 64 hex
-- characters, so nothing that reads it has to learn a new shape): it is reported by app.schema_fingerprint_version()
-- and recorded in the manifest as `schemaFingerprintVersion`. A manifest without that field is a v1 manifest and is
-- verified with the v1 algorithm — the verifier says which version it used instead of silently comparing the wrong
-- thing. app.schema_fingerprint_v1() is kept, unchanged, for exactly that purpose.

-- ---------------------------------------------------------------- 1. the v1 algorithm, preserved
create or replace function app.schema_fingerprint_v1()
  returns text
  language sql stable security definer set search_path = public, app as
$$
  with parts as (
    select 'policy' as kind, p.schemaname || '.' || p.tablename || '.' || p.policyname as name,
           coalesce(p.qual, '') || '|' || coalesce(p.with_check, '') || '|' || array_to_string(p.roles, ',') as body
      from pg_policies p where p.schemaname in ('public', 'app')
    union all
    select 'function', n.nspname || '.' || pr.proname || '(' || pg_get_function_identity_arguments(pr.oid) || ')',
           pr.prosrc
      from pg_proc pr join pg_namespace n on n.oid = pr.pronamespace
     where n.nspname in ('public', 'app')
    union all
    select 'trigger', c.relname || '.' || t.tgname, pg_get_triggerdef(t.oid) || '|enabled=' || t.tgenabled::text
      from pg_trigger t join pg_class c on c.oid = t.tgrelid
     where not t.tgisinternal
    union all
    select 'grant', g.table_schema || '.' || g.table_name || '.' || g.grantee, g.privilege_type
      from information_schema.table_privileges g
     where g.table_schema in ('public', 'app')
    union all
    select 'role', r.rolname,
           concat_ws(',', r.rolsuper, r.rolbypassrls, r.rolcanlogin, r.rolinherit) ||
           '|' || coalesce((select string_agg(m.rolname, ',' order by m.rolname)
                              from pg_auth_members am join pg_roles m on m.oid = am.roleid
                             where am.member = r.oid), '')
      from pg_roles r
     where r.rolname like 'ios\_%'
  )
  select encode(digest(coalesce(string_agg(kind || '|' || name || '|' || body, E'\n' order by kind, name), ''),
                       'sha256'), 'hex')
    from parts
$$;
alter function app.schema_fingerprint_v1() owner to ios_definer;
revoke all on function app.schema_fingerprint_v1() from public;
grant execute on function app.schema_fingerprint_v1() to ios_anchor;

-- ---------------------------------------------------------------- 2. v2
create or replace function app.schema_fingerprint()
  returns text
  language sql stable security definer set search_path = public, app as
$$
  with parts as (
    -- every v1 input, unchanged
    select 'policy' as kind, p.schemaname || '.' || p.tablename || '.' || p.policyname as name,
           coalesce(p.qual, '') || '|' || coalesce(p.with_check, '') || '|' || array_to_string(p.roles, ',') as body
      from pg_policies p where p.schemaname in ('public', 'app')
    union all
    select 'function', n.nspname || '.' || pr.proname || '(' || pg_get_function_identity_arguments(pr.oid) || ')',
           pr.prosrc
      from pg_proc pr join pg_namespace n on n.oid = pr.pronamespace
     where n.nspname in ('public', 'app')
    union all
    select 'trigger', c.relname || '.' || t.tgname, pg_get_triggerdef(t.oid) || '|enabled=' || t.tgenabled::text
      from pg_trigger t join pg_class c on c.oid = t.tgrelid
     where not t.tgisinternal
    union all
    select 'grant', g.table_schema || '.' || g.table_name || '.' || g.grantee, g.privilege_type
      from information_schema.table_privileges g
     where g.table_schema in ('public', 'app')
    union all
    select 'role', r.rolname,
           concat_ws(',', r.rolsuper, r.rolbypassrls, r.rolcanlogin, r.rolinherit) ||
           '|' || coalesce((select string_agg(m.rolname, ',' order by m.rolname)
                              from pg_auth_members am join pg_roles m on m.oid = am.roleid
                             where am.member = r.oid), '')
      from pg_roles r
     where r.rolname like 'ios\_%'
    -- NEW in v2: the four attributes on their own line, so a change cannot hide inside a concat format change
    union all
    select 'role_attr', r.rolname,
           concat_ws('|', 'super=' || r.rolsuper, 'bypassrls=' || r.rolbypassrls,
                          'canlogin=' || r.rolcanlogin, 'inherit=' || r.rolinherit)
      from pg_roles r
     where r.rolname like 'ios\_%'
    -- NEW in v2: every membership touching an ios_* role, in BOTH directions and regardless of the other role's name.
    -- This is the grant the review asked for: `grant ios_anchor to a_new_role` must move the fingerprint.
    union all
    select 'membership', m.rolname || ' -> ' || g.rolname,
           'admin=' || am.admin_option::text
      from pg_auth_members am
      join pg_roles g on g.oid = am.roleid
      join pg_roles m on m.oid = am.member
     where g.rolname like 'ios\_%' or m.rolname like 'ios\_%'
    -- NEW in v2: function ACLs. proacl NULL means "the default", which is printed as such rather than skipped:
    -- revoking a default grant is as much a change as adding one.
    union all
    select 'function_acl', n.nspname || '.' || pr.proname || '(' || pg_get_function_identity_arguments(pr.oid) || ')',
           coalesce(pr.proacl::text, '<default>')
      from pg_proc pr join pg_namespace n on n.oid = pr.pronamespace
     where n.nspname in ('public', 'app')
  )
  select encode(digest(coalesce(string_agg(kind || '|' || name || '|' || body, E'\n' order by kind, name), ''),
                       'sha256'), 'hex')
    from parts
$$;
alter function app.schema_fingerprint() owner to ios_definer;
revoke all on function app.schema_fingerprint() from public;
grant execute on function app.schema_fingerprint() to ios_anchor;

-- ---------------------------------------------------------------- 3. which algorithm produced it
create or replace function app.schema_fingerprint_version()
  returns integer language sql immutable as $$ select 2 $$;
alter function app.schema_fingerprint_version() owner to ios_owner;
revoke all on function app.schema_fingerprint_version() from public;
grant execute on function app.schema_fingerprint_version() to ios_anchor;
