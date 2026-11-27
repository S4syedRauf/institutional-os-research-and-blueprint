-- 0011_pii_redaction.sql — A1 / ADR-0014: no personal values in the ledger.
--
-- Migration 0010 stored to_jsonb(NEW)/to_jsonb(OLD) verbatim, so every `person` event carried given_name,
-- family_name and date_of_birth in plaintext, in a table that can never be updated or deleted. This migration
-- replaces the image format for `person` (and `account.subject`) with salted/opaque digests, adds the per-row
-- salt that makes those digests unenumerable, and defines erasure as a supported write.
--
-- It does NOT rewrite history: rows written before this migration are synthetic fixtures (ADR-0014 §6) and
-- rewriting them would break the chain that the whole design rests on.

-- ---------------------------------------------------------------- 1. the salt, and the erasure shape
-- Nullable on purpose: erasure sets it to NULL, and the check constraint below is what forbids a half-erased row.
-- (A NOT NULL column could not represent the erased state at all.)
alter table person add column pii_salt bytea default gen_random_bytes(32);
alter table person add column pii_erased_at timestamptz;
comment on column person.pii_salt is
  'Per-row 32-byte salt for the ledger digest of this row''s personal values (ADR-0014). Never copied into audit_event. Null after erasure.';
comment on column person.pii_erased_at is
  'When the personal values in this row were erased. Non-null iff pii_salt is null: erasure is all-or-nothing.';
-- A half-erasure is the failure mode that matters: values left behind with no salt to make their digests
-- unenumerable. The constraint makes the two states the only two states.
alter table person add constraint person_erasure_shape check (
  pii_salt is not null
  or (given_name = '' and family_name = '' and date_of_birth is null and pii_erased_at is not null)
);

-- ---------------------------------------------------------------- 2. the digest of a person's personal values
-- Salted, so a ledger-only reader cannot enumerate a date of birth (a ~30k-value space) or a name. The salt lives
-- in person, not in the ledger; that separation is the whole control.
create or replace function app.person_pii_digest(p_salt bytea, p_given text, p_family text, p_dob date)
  returns text
  language sql immutable as
$$
  select case
           when p_salt is null then 'erased'
           else 'sha256:' || encode(digest(
                  p_salt || convert_to(coalesce(p_given, '') || '|' || coalesce(p_family, '') || '|' ||
                                       coalesce(p_dob::text, ''), 'UTF8'), 'sha256'), 'hex')
         end
$$;
alter function app.person_pii_digest(bytea, text, text, date) owner to ios_definer;
revoke all on function app.person_pii_digest(bytea, text, text, date) from public;

-- ---------------------------------------------------------------- 3. one definition of an image
-- Used by the trigger, the baseline and the diff. One function, so the three cannot disagree about what an image
-- is — the same reason there is only one serialization for the digest.
create or replace function app.authz_projection(p_tbl text, p_doc jsonb)
  returns jsonb
  language sql immutable as
$$
  select case p_tbl
    when 'person' then
      (p_doc - 'given_name' - 'family_name' - 'date_of_birth' - 'pii_salt')
      || jsonb_build_object('pii', app.person_pii_digest(
           -- to_jsonb(bytea) renders hex as '\x....' (bytea_output=hex); tolerate the escape form too.
           case when p_doc ->> 'pii_salt' like '\\x%'
                then decode(substr(p_doc ->> 'pii_salt', 3), 'hex')
                when p_doc ? 'pii_salt' then decode(p_doc ->> 'pii_salt', 'hex')
                else null end,
           p_doc ->> 'given_name', p_doc ->> 'family_name', (p_doc ->> 'date_of_birth')::date))
    when 'account' then
      -- An OIDC subject is an opaque high-entropy identifier (a UUID), so an unkeyed digest is not enumerable.
      -- If an IdP ever issues a guessable sub (an email address), this branch must become salted (ADR-0014 §4).
      (p_doc - 'subject')
      || jsonb_build_object('subject_sha256',
           'sha256:' || encode(digest(coalesce(p_doc ->> 'subject', ''), 'sha256'), 'hex'))
    else p_doc
  end
$$;
alter function app.authz_projection(text, jsonb) owner to ios_definer;
revoke all on function app.authz_projection(text, jsonb) from public;

-- ---------------------------------------------------------------- 4. the trigger: project, name the changed columns, mark erasure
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
  v_changed  jsonb := null;
  v_prev_t   text := coalesce(current_setting('app.tenant_id', true), '');
begin
  if tg_op = 'DELETE' then
    v_tenant := old.tenant_id;
    v_before := app.authz_projection(tg_table_name, to_jsonb(old));
  else
    v_tenant := new.tenant_id;
    v_after  := app.authz_projection(tg_table_name, to_jsonb(new));
  end if;
  if tg_op = 'UPDATE' then
    v_before := app.authz_projection(tg_table_name, to_jsonb(old));
    -- What changed, by COLUMN NAME. The values are exactly what must not be recorded; the names are the audit
    -- value the plaintext image was accidentally providing.
    select coalesce(jsonb_agg(n.key order by n.key), '[]'::jsonb)
      into v_changed
      from jsonb_each(to_jsonb(new)) n
      join jsonb_each(to_jsonb(old)) o on o.key = n.key
     where n.value is distinct from o.value;
  end if;
  -- tenant_idp has no surrogate key: its identity is the issuer.
  if tg_table_name = 'tenant_idp' then
    v_row_id := case when tg_op = 'DELETE' then old.issuer else new.issuer end;
  else
    v_row_id := case when tg_op = 'DELETE' then old.id::text else new.id::text end;
  end if;
  v_action := 'authz.row.' || case tg_op when 'INSERT' then 'insert' when 'UPDATE' then 'update' else 'delete' end;
  -- Erasure is a distinct action, not an update that happens to be empty: reconciliation treats it as the valid
  -- end state for the row, and an operator reading the ledger sees an erasure, not a strange blank image.
  -- Reading old.pii_salt directly would raise "record old has no field" on the other five tables, so the field is
  -- reached through the jsonb image, which simply lacks the key there.
  if tg_table_name = 'person' and tg_op = 'UPDATE'
     and (to_jsonb(old) ->> 'pii_salt') is not null
     and (to_jsonb(new) ->> 'pii_salt') is null then
    v_action := 'authz.row.erase';
  end if;
  v_detail := jsonb_build_object('source', app.write_source(), 'actor', app.account_id());
  if v_changed is not null then v_detail := v_detail || jsonb_build_object('changed', v_changed); end if;
  if v_action = 'authz.row.erase' then v_detail := v_detail || jsonb_build_object('erased', true); end if;
  if v_before is not null then v_detail := v_detail || jsonb_build_object('before', v_before); end if;
  if v_after  is not null then v_detail := v_detail || jsonb_build_object('after',  v_after);  end if;
  -- The chain trigger (0003) takes tenant and actor from the request context. A superuser session has none, and
  -- the event must still land in the CHANGED ROW's tenant, so the context is set for the insert and restored.
  perform set_config('app.tenant_id', v_tenant::text, true);
  begin
    insert into audit_event (tenant_id, seq, occurred_at, action, object_type, object_id, detail, hash)
    values (v_tenant, 0, clock_timestamp(), v_action, tg_table_name, v_row_id, v_detail, '\x'::bytea);
  exception when others then
    perform set_config('app.tenant_id', v_prev_t, true);
    raise;
  end;
  perform set_config('app.tenant_id', v_prev_t, true);
  return null; -- AFTER trigger
end
$$;
alter function app.authz_row_change() owner to ios_definer;

-- ---------------------------------------------------------------- 5. baseline uses the same projection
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
              jsonb_build_object('source', 'baseline', 'after', app.authz_projection(t, to_jsonb(r))),
              '\x'::bytea);
      n := n + 1;
    end loop;
  end loop;
  perform set_config('app.tenant_id', v_prev, true);
  return n;
end
$$;
alter function app.authz_baseline(uuid) owner to ios_definer;

-- ---------------------------------------------------------------- 6. the diff compares projected rows on BOTH sides
create or replace function app.authz_state_diff(p_tenant uuid)
  returns table (kind text, tbl text, row_id text, expected jsonb, actual jsonb)
  language sql stable security definer set search_path = public, app as
$$
  with head as (select coalesce(max(seq), 0) as seq from audit_event where tenant_id = p_tenant),
  expected as (select r.tbl, r.row_id, r.doc from app.authz_replay(p_tenant, (select seq from head)) r),
  actual as (
    select 'account'::text as tbl, a.id::text as row_id, app.authz_projection('account', to_jsonb(a)) as doc from account a where a.tenant_id = p_tenant
    union all select 'role_grant', g.id::text, to_jsonb(g) from role_grant g where g.tenant_id = p_tenant
    union all select 'relationship', r.id::text, to_jsonb(r) from relationship r where r.tenant_id = p_tenant
    union all select 'person', p.id::text, app.authz_projection('person', to_jsonb(p)) from person p where p.tenant_id = p_tenant
    union all select 'tenant_idp', i.issuer, to_jsonb(i) from tenant_idp i where i.tenant_id = p_tenant
    union all select 'org_unit', o.id::text, to_jsonb(o) from org_unit o where o.tenant_id = p_tenant
  )
  -- a row the ledger never saw created: the trigger was off
  select 'missing_event', a.tbl, a.row_id, null::jsonb, a.doc
    from actual a left join expected e using (tbl, row_id) where e.row_id is null
  union all
  -- an event that implies a row the table no longer has: the trigger was off, or a delete was hidden
  select 'missing_row', e.tbl, e.row_id, e.doc, null::jsonb
    from expected e left join actual a using (tbl, row_id) where a.row_id is null
  union all
  -- both exist and disagree: the content changed behind the trigger's back
  select 'content_mismatch', a.tbl, a.row_id, e.doc, a.doc
    from actual a join expected e using (tbl, row_id) where a.doc is distinct from e.doc
  union all
  -- the shape changed: a column was added or dropped without a baseline (ADR-0013 consequences)
  select 'shape_mismatch', a.tbl, a.row_id, e.doc, a.doc
    from actual a join expected e using (tbl, row_id)
   where a.doc is not distinct from e.doc
     and (select array_agg(k order by k) from jsonb_object_keys(a.doc) k)
         is distinct from (select array_agg(k order by k) from jsonb_object_keys(e.doc) k)
$$;
alter function app.authz_state_diff(uuid) owner to ios_definer;

-- ---------------------------------------------------------------- 7. the live digest uses the same projection
-- Without this, the live digest is taken over raw rows while the replay digest is taken over projected rows, and
-- every tenant with a person in it reports digest_mismatch. Same rows, same serialization, one definition.
create or replace function app.authz_state_digest(p_tenant uuid)
  returns table (head_seq bigint, digest text, row_count bigint)
  language sql stable security definer set search_path = public, app as
$$
  with rows as (
    select 'account'::text as t, a.id::text as rid, app.authz_projection('account', to_jsonb(a)) as doc from account a where a.tenant_id = p_tenant
    union all
    select 'role_grant', g.id::text, to_jsonb(g) from role_grant g where g.tenant_id = p_tenant
    union all
    select 'relationship', r.id::text, to_jsonb(r) from relationship r where r.tenant_id = p_tenant
    union all
    select 'person', p.id::text, app.authz_projection('person', to_jsonb(p)) from person p where p.tenant_id = p_tenant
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
