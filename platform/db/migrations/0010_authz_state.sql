-- 0010 Authorization-state integrity (ADR-0013, task T-1.5)
--
-- The ledger records what the APPLICATION did. It cannot see what a superuser does with psql, and the six tables
-- that decide access — role_grant, relationship, account, person, tenant_idp, org_unit — were outside the chain
-- entirely. A quiet `insert into role_grant` granted admin on every tenant and left no trace.
--
-- This migration closes that:
--   * one AFTER trigger on the six tables writes a row-change event into the EXISTING hash chain, carrying
--     before/after as jsonb, the actor from the request context, and a source marker;
--   * every row that already exists gets a `authz.row.baseline` event, so replay can account for it (otherwise
--     every pre-existing row would look like an unattributed insert forever);
--   * app.authz_replay() folds events into the state they imply, and app.authz_state_digest() /
--     app.authz_replay_digest() render both sides through ONE canonical form so they cannot disagree;
--   * app.authz_state_diff() reports the differences, including rows with no event at all;
--   * app.schema_fingerprint() covers policies, function bodies, trigger definitions and role grants, so an
--     attacker who disables the trigger to make a forged state reconcile also changes the fingerprint.
--
-- Everything here is SECURITY DEFINER, owned by ios_definer (BYPASSRLS), and executable by ios_anchor only:
-- reconciliation reads every row of a tenant, which is exactly what the application role must not be able to do.
--
-- NOT detected, stated in the ADR: a change made with the trigger disabled and undone before the next
-- reconciliation; a superuser who also rewrites the ledger; a forged app.write_source.

-- ---------------------------------------------------------------- the source marker
-- ios_definer (BYPASSRLS, owns the SECURITY DEFINER functions) needs exactly three things it did not have: read
-- access to the two tables whose policies would otherwise filter it, and the ability to append one audit row.
-- ios_owner cannot stand in for it: FORCE ROW LEVEL SECURITY applies to the owner too, so an owner-owned function
-- would compute a digest over rows it silently could not see.
grant select on person, org_unit, tenant to ios_definer;
grant insert on audit_event to ios_definer;
grant usage on sequence audit_event_id_seq to ios_definer;

create or replace function app.write_source() returns text
  language sql stable as
$$ select coalesce(nullif(current_setting('app.write_source', true), ''),
                   case when app.account_id() is null then 'unattributed' else 'api' end) $$;

alter function app.write_source() owner to ios_owner;
grant execute on function app.write_source() to ios_definer;

-- ---------------------------------------------------------------- the row-change trigger
create or replace function app.authz_row_change() returns trigger
  language plpgsql security definer set search_path = public, app as
$$
declare
  v_tenant   uuid;
  v_row_id   text;
  v_before   jsonb;
  v_after    jsonb;
  v_action   text;
  v_detail   jsonb;
  v_prev_t   text := coalesce(current_setting('app.tenant_id', true), '');
begin
  if tg_op = 'DELETE' then
    v_tenant := old.tenant_id;
    v_before := to_jsonb(old);
  else
    v_tenant := new.tenant_id;
    v_after  := to_jsonb(new);
  end if;
  if tg_op = 'UPDATE' then
    v_before := to_jsonb(old);
  end if;

  -- tenant_idp has no surrogate key: its identity is the issuer.
  if tg_table_name = 'tenant_idp' then
    v_row_id := case when tg_op = 'DELETE' then old.issuer else new.issuer end;
  else
    v_row_id := case when tg_op = 'DELETE' then old.id::text else new.id::text end;
  end if;

  v_action := 'authz.row.' || case tg_op when 'INSERT' then 'insert' when 'UPDATE' then 'update' else 'delete' end;

  -- The row snapshots are stored EXACTLY as to_jsonb renders them, nulls included: the digest compares these
  -- against to_jsonb(live row), and a stripped null would be a permanent, meaningless mismatch.
  v_detail := jsonb_build_object('source', app.write_source(), 'actor', app.account_id());
  if v_before is not null then v_detail := v_detail || jsonb_build_object('before', v_before); end if;
  if v_after  is not null then v_detail := v_detail || jsonb_build_object('after',  v_after);  end if;

  -- The chain trigger (0003) takes tenant and actor from the request context. A superuser session has none, and
  -- the event must still land in the CHANGED ROW's tenant, so the context is set for the insert and restored.
  perform set_config('app.tenant_id', v_tenant::text, true);
  begin
    insert into audit_event (tenant_id, seq, occurred_at, action, object_type, object_id, detail, hash)
    values (v_tenant, 0, clock_timestamp(), v_action, tg_table_name, v_row_id,
            v_detail,
            '\x'::bytea);
  exception when others then
    -- An audit write that fails must not silently swallow the data change, and must not pretend to have recorded
    -- it either: raise, so the transaction that made the change rolls back.
    perform set_config('app.tenant_id', v_prev_t, true);
    raise;
  end;
  perform set_config('app.tenant_id', v_prev_t, true);

  return null; -- AFTER trigger
end
$$;

alter function app.authz_row_change() owner to ios_definer;

do $$
declare t text;
begin
  foreach t in array array['role_grant', 'relationship', 'account', 'person', 'tenant_idp', 'org_unit'] loop
    execute format('drop trigger if exists authz_row_change on %I', t);
    execute format(
      'create trigger authz_row_change after insert or update or delete on %I
         for each row execute function app.authz_row_change()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------- baseline
-- One event per existing row, so replay can account for rows that predate the trigger. Written as ios_definer with
-- an explicit tenant context per row; `source` is 'baseline' so it is never mistaken for an unattributed change.
-- Idempotent and callable per tenant: a migration that backfills rows, or an operator enabling this on an existing
-- database, uses the same function the initial migration uses.
create or replace function app.authz_baseline(p_tenant uuid default null)
  returns bigint
  language plpgsql security definer set search_path = public, app as
$$
declare
  t      text;
  r      record;
  n      bigint := 0;
  v_prev text := coalesce(current_setting('app.tenant_id', true), '');
begin
  foreach t in array array['role_grant', 'relationship', 'account', 'person', 'tenant_idp', 'org_unit'] loop
    for r in execute format(
        'select x.* from %I x
          where ($1 is null or x.tenant_id = $1)
            and not exists (select 1 from audit_event e
                             where e.tenant_id = x.tenant_id
                               and e.object_type = %L
                               and e.object_id = %s
                               and e.action like ''authz.row.%%'')',
        t, t, case when t = 'tenant_idp' then 'x.issuer' else 'x.id::text' end)
      using p_tenant
    loop
      perform set_config('app.tenant_id', (to_jsonb(r)->>'tenant_id'), true);
      insert into audit_event (tenant_id, seq, occurred_at, action, object_type, object_id, detail, hash)
      values ((to_jsonb(r)->>'tenant_id')::uuid, 0, clock_timestamp(), 'authz.row.baseline', t,
              case when t = 'tenant_idp' then to_jsonb(r)->>'issuer' else to_jsonb(r)->>'id' end,
              jsonb_build_object('source', 'baseline', 'after', to_jsonb(r)),
              '\x'::bytea);
      n := n + 1;
    end loop;
  end loop;
  perform set_config('app.tenant_id', v_prev, true);
  return n;
end
$$;

alter function app.authz_baseline(uuid) owner to ios_definer;

select app.authz_baseline() as baseline_events_written;

-- ---------------------------------------------------------------- one canonical form
-- ios_anchor can read chain heads but no table. Reconciliation needs the tenant list, which is the one thing it
-- cannot get from app.audit_heads() (a tenant with no audit event yet has no head).
create or replace function app.authz_tenants()
  returns table (tenant_id uuid)
  language sql stable security definer set search_path = public, app as
$$ select id from tenant order by id $$;

alter function app.authz_tenants() owner to ios_definer;

-- A digest is only useful if two implementations cannot disagree. So there is exactly one serialization, here:
--   line   := table || '|' || row_id || '|' || jsonb::text     (jsonb text output: keys sorted, canonical)
--   digest := sha256(string_agg(line, '\n' order by table, row_id))
create or replace function app.authz_row_line(p_table text, p_row_id text, p_doc jsonb) returns text
  language sql immutable as
$$ select p_table || '|' || p_row_id || '|' || p_doc::text $$;

alter function app.authz_row_line(text, text, jsonb) owner to ios_owner;

-- The live state of one tenant, with the head sequence from the SAME snapshot: one statement, one snapshot, so the
-- digest and the seq it is filed under cannot skew even under concurrent writes (a write appends its event in the
-- same transaction that changes the row).
create or replace function app.authz_state_digest(p_tenant uuid)
  returns table (head_seq bigint, digest text, row_count bigint)
  language sql stable security definer set search_path = public, app as
$$
  with rows as (
    select 'account'::text as t, a.id::text as rid, to_jsonb(a) as doc from account a where a.tenant_id = p_tenant
    union all
    select 'role_grant', g.id::text, to_jsonb(g) from role_grant g where g.tenant_id = p_tenant
    union all
    select 'relationship', r.id::text, to_jsonb(r) from relationship r where r.tenant_id = p_tenant
    union all
    select 'person', p.id::text, to_jsonb(p) from person p where p.tenant_id = p_tenant
    union all
    select 'tenant_idp', i.issuer, to_jsonb(i) from tenant_idp i where i.tenant_id = p_tenant
    union all
    select 'org_unit', o.id::text, to_jsonb(o) from org_unit o where o.tenant_id = p_tenant
  )
  select coalesce((select max(e.seq) from audit_event e where e.tenant_id = p_tenant), 0),
         encode(digest(coalesce(string_agg(app.authz_row_line(t, rid, doc), E'\n' order by t, rid), ''), 'sha256'), 'hex'),
         count(*)
    from rows
$$;

alter function app.authz_state_digest(uuid) owner to ios_definer;

-- Replay: fold the row-change events up to p_to_seq into the state they imply.
-- Only 'authz.row.*' actions are read, so a change is counted exactly once even though the application also
-- records its own events (grant.created, …).
create or replace function app.authz_replay(p_tenant uuid, p_to_seq bigint)
  returns table (tbl text, row_id text, doc jsonb)
  language plpgsql stable security definer set search_path = public, app as
$$
declare
  e   record;
  st  jsonb := '{}'::jsonb;
  k   text;
begin
  for e in select action, object_type, object_id, detail
             from audit_event
            where tenant_id = p_tenant
              and seq <= p_to_seq
              and action like 'authz.row.%'
            order by seq
  loop
    k := e.object_type || '|' || coalesce(e.object_id, '');
    if e.action = 'authz.row.delete' then
      st := st - k;
    else
      if e.detail ? 'after' then
        st := jsonb_set(st, array[k], e.detail -> 'after', true);
      end if;
    end if;
  end loop;
  return query select split_part(x.k, '|', 1), substr(x.k, strpos(x.k, '|') + 1), x.v
                 from jsonb_each(st) as x(k, v);
end
$$;

alter function app.authz_replay(uuid, bigint) owner to ios_definer;

create or replace function app.authz_replay_digest(p_tenant uuid, p_to_seq bigint)
  returns table (digest text, row_count bigint)
  language sql stable security definer set search_path = public, app as
$$
  select encode(digest(coalesce(string_agg(app.authz_row_line(tbl, row_id, doc), E'\n' order by tbl, row_id), ''),
                       'sha256'), 'hex'),
         count(*)
    from app.authz_replay(p_tenant, p_to_seq)
$$;

alter function app.authz_replay_digest(uuid, bigint) owner to ios_definer;

-- Reconciliation: the expected state (replay to the head) against the actual tables. Raw rows, not effective
-- access: an effective check would silently absorb a grant that is currently outside its validity window.
create or replace function app.authz_state_diff(p_tenant uuid)
  returns table (kind text, tbl text, row_id text, expected jsonb, actual jsonb)
  language sql stable security definer set search_path = public, app as
$$
  with head as (select coalesce(max(seq), 0) as seq from audit_event where tenant_id = p_tenant),
  expected as (select r.tbl, r.row_id, r.doc from app.authz_replay(p_tenant, (select seq from head)) r),
  actual as (
    select 'account'::text as tbl, a.id::text as row_id, to_jsonb(a) as doc from account a where a.tenant_id = p_tenant
    union all select 'role_grant', g.id::text, to_jsonb(g) from role_grant g where g.tenant_id = p_tenant
    union all select 'relationship', r.id::text, to_jsonb(r) from relationship r where r.tenant_id = p_tenant
    union all select 'person', p.id::text, to_jsonb(p) from person p where p.tenant_id = p_tenant
    union all select 'tenant_idp', i.issuer, to_jsonb(i) from tenant_idp i where i.tenant_id = p_tenant
    union all select 'org_unit', o.id::text, to_jsonb(o) from org_unit o where o.tenant_id = p_tenant
  )
  -- a row the ledger never saw created: the trigger was off
  select 'missing_event', a.tbl, a.row_id, null::jsonb, a.doc
    from actual a left join expected e using (tbl, row_id) where e.row_id is null
  union all
  -- the ledger says the row exists, the table does not
  select 'missing_row', e.tbl, e.row_id, e.doc, null::jsonb
    from expected e left join actual a using (tbl, row_id) where a.row_id is null
  union all
  -- both exist, different content
  select 'content_mismatch', a.tbl, a.row_id, e.doc, a.doc
    from actual a join expected e using (tbl, row_id) where e.doc is distinct from a.doc
  union all
  -- both exist, same content, different shape: a migration changed the table under the ledger
  select 'shape_mismatch', a.tbl, a.row_id, e.doc, a.doc
    from actual a join expected e using (tbl, row_id)
   where e.doc = a.doc
     and (select array_agg(k order by k) from jsonb_object_keys(e.doc) k)
      is distinct from (select array_agg(k order by k) from jsonb_object_keys(a.doc) k)
$$;

alter function app.authz_state_diff(uuid) owner to ios_definer;

-- Unattributed changes: events with no actor and no declared source. Reported separately because they are a
-- different failure from "the tables disagree with the ledger" — here the ledger saw the change and cannot say who.
create or replace function app.authz_unattributed(p_tenant uuid, p_since_seq bigint default 0)
  returns table (seq bigint, tbl text, row_id text, action text, occurred_at timestamptz)
  language sql stable security definer set search_path = public, app as
$$
  select e.seq, e.object_type, coalesce(e.object_id, ''), e.action, e.occurred_at
    from audit_event e
   where e.tenant_id = p_tenant
     and e.seq > p_since_seq
     and e.action like 'authz.row.%'
     and e.action <> 'authz.row.baseline'
     and e.actor_id is null
     and coalesce(e.detail ->> 'source', 'unattributed') = 'unattributed'
   order by e.seq
$$;

alter function app.authz_unattributed(uuid, bigint) owner to ios_definer;

-- ---------------------------------------------------------------- schema fingerprint
-- The digest of the tables is only honest if the machinery that produced it is the machinery we think it is. A
-- superuser who wants a forged state to reconcile can drop the trigger; the tables would then agree with a ledger
-- that never saw the change. The fingerprint covers the policies, the function bodies, the trigger definitions and
-- the role grants, so that move is visible in the manifest.
create or replace function app.schema_fingerprint()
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
    -- tgenabled is part of the fingerprint on purpose: pg_get_triggerdef() does not say whether a trigger is
    -- enabled, so without it "disable the trigger, then edit a row" would leave the fingerprint unchanged — the
    -- exact move this fingerprint exists to catch.
    select 'trigger', c.relname || '.' || t.tgname, pg_get_triggerdef(t.oid) || '|enabled=' || t.tgenabled::text
      from pg_trigger t join pg_class c on c.oid = t.tgrelid
     where not t.tgisinternal
    union all
    -- table privileges per role, so granting ios_anchor more power is visible
    select 'grant', g.table_schema || '.' || g.table_name || '.' || g.grantee, g.privilege_type
      from information_schema.table_privileges g
     where g.table_schema in ('public', 'app')
    union all
    -- role attributes and memberships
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

alter function app.schema_fingerprint() owner to ios_definer;

-- ---------------------------------------------------------------- privileges
revoke all on function app.authz_row_change() from public;
revoke all on function app.write_source() from public;
revoke all on function app.authz_baseline(uuid) from public;
revoke all on function app.authz_tenants() from public;
revoke all on function app.authz_state_digest(uuid) from public;
revoke all on function app.authz_replay(uuid, bigint) from public;
revoke all on function app.authz_replay_digest(uuid, bigint) from public;
revoke all on function app.authz_state_diff(uuid) from public;
revoke all on function app.authz_unattributed(uuid, bigint) from public;
revoke all on function app.schema_fingerprint() from public;

grant execute on function app.authz_state_digest(uuid), app.authz_replay(uuid, bigint),
                    app.authz_replay_digest(uuid, bigint), app.authz_state_diff(uuid),
                    app.authz_unattributed(uuid, bigint), app.schema_fingerprint(),
                    app.authz_baseline(uuid), app.authz_tenants()
  to ios_anchor;

-- The application role must not be able to read a whole tenant's authorization state through these functions, and
-- must not be able to call the replay (it would be a second, unlogged read path). Explicit revoke, not "no grant":
-- ios_app may already have EXECUTE through PUBLIC.
revoke execute on function app.authz_state_digest(uuid), app.authz_replay(uuid, bigint),
                          app.authz_replay_digest(uuid, bigint), app.authz_state_diff(uuid),
                          app.authz_unattributed(uuid, bigint), app.schema_fingerprint(),
                          app.authz_tenants()
  from ios_app;
