-- 0003 Audit ledger (module: audit — ADR-0006)
--
-- Guarantees:
--   * append-only: UPDATE / DELETE / TRUNCATE raise for every role
--     (only a superuser can disable the trigger, and the hash chain then
--     exposes the tampering);
--   * tamper-evident: per-tenant SHA-256 chain, hash_n = sha256(hash_{n-1} || canonical(row_n));
--   * unspoofable: tenant, actor, time and sequence are set by the database
--     from the request context, never from the caller's values;
--   * tenant-visible: RLS lets a tenant's admins read their own ledger.

create table audit_event (
  id           bigint generated always as identity primary key,
  tenant_id    uuid not null references tenant(id),
  seq          bigint not null,
  occurred_at  timestamptz not null,
  actor_id     uuid,                     -- account; null only for system jobs
  action       text not null check (action ~ '^[a-z][a-z0-9_.]{2,80}$'),
  object_type  text not null,
  object_id    text,
  purpose      text,                     -- why (e.g. 'safeguarding.case_review')
  detail       jsonb not null default '{}'::jsonb,
  prev_hash    bytea,
  hash         bytea not null,
  unique (tenant_id, seq)
);

create or replace function app.audit_canonical(e audit_event) returns bytea
  language sql immutable as
$$
  select convert_to(concat_ws('|',
    e.tenant_id::text, e.seq::text,
    to_char(e.occurred_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
    coalesce(e.actor_id::text, '-'), e.action, e.object_type,
    coalesce(e.object_id, '-'), coalesce(e.purpose, '-'), e.detail::text), 'UTF8')
$$;

create or replace function app.audit_before_insert() returns trigger
  language plpgsql security definer set search_path = public, app as
$$
declare
  last record;
begin
  if app.tenant_id() is null then
    raise exception 'audit: no tenant context';
  end if;
  new.tenant_id   := app.tenant_id();
  new.actor_id    := app.account_id();
  new.occurred_at := clock_timestamp();
  -- serialise writers per tenant so the chain cannot fork
  perform pg_advisory_xact_lock(hashtextextended('audit:' || new.tenant_id::text, 0));
  select seq, hash into last from audit_event
   where tenant_id = new.tenant_id order by seq desc limit 1;
  new.seq       := coalesce(last.seq, 0) + 1;
  new.prev_hash := last.hash;
  new.hash      := digest(coalesce(last.hash, '\x'::bytea) || app.audit_canonical(new), 'sha256');
  return new;
end
$$;

create or replace function app.audit_block_change() returns trigger
  language plpgsql as
$$
begin
  raise exception 'audit_event is append-only (% blocked)', tg_op;
end
$$;

create trigger audit_event_chain before insert on audit_event
  for each row execute function app.audit_before_insert();
create trigger audit_event_no_update before update or delete on audit_event
  for each row execute function app.audit_block_change();
create trigger audit_event_no_truncate before truncate on audit_event
  for each statement execute function app.audit_block_change();

-- Verify a tenant's chain. Returns the first broken seq, or null if intact.
create or replace function app.verify_audit_chain(p_tenant uuid) returns bigint
  language plpgsql stable security definer set search_path = public, app as
$$
declare
  e audit_event;
  prev bytea := null;
  expected_seq bigint := 1;
begin
  -- The app may only verify its own tenant; operators (superuser sessions,
  -- e.g. the backup/restore drill) may verify any tenant.
  if p_tenant is distinct from app.tenant_id()
     and not (select rolsuper from pg_roles where rolname = session_user) then
    raise exception 'audit: cannot verify another tenant';
  end if;
  for e in select * from audit_event where tenant_id = p_tenant order by seq loop
    if e.seq <> expected_seq
       or e.prev_hash is distinct from prev
       or e.hash <> digest(coalesce(prev, '\x'::bytea) || app.audit_canonical(e), 'sha256') then
      return e.seq;
    end if;
    prev := e.hash;
    expected_seq := expected_seq + 1;
  end loop;
  return null;
end
$$;

-- Convenience for application code: record(action, object_type, object_id, purpose, detail)
create or replace function app.audit(p_action text, p_object_type text, p_object_id text,
                                     p_purpose text default null, p_detail jsonb default '{}'::jsonb)
  returns void language sql as
$$
  insert into audit_event (tenant_id, seq, occurred_at, action, object_type, object_id, purpose, detail, hash)
  values (app.tenant_id(), 0, now(), p_action, p_object_type, p_object_id, p_purpose, p_detail, '\x')
$$;

alter table audit_event owner to ios_owner;
alter function app.audit_before_insert() owner to ios_definer;
alter function app.verify_audit_chain(uuid) owner to ios_definer;
alter function app.audit_canonical(audit_event) owner to ios_owner;
alter function app.audit_block_change() owner to ios_owner;
alter function app.audit(text, text, text, text, jsonb) owner to ios_owner;

grant select on audit_event to ios_definer;
grant select, insert on audit_event to ios_app;
grant execute on function app.audit(text, text, text, text, jsonb), app.verify_audit_chain(uuid) to ios_app;
revoke update, delete, truncate on audit_event from ios_app;

alter table audit_event enable row level security;
alter table audit_event force row level security;

-- Insert: any authenticated context of this tenant (the trigger overwrites
-- tenant/actor anyway). Read: my own events, or everything if I hold an
-- admin or auditor grant in this tenant.
create policy audit_insert on audit_event for insert
  with check (tenant_id = app.tenant_id());
create policy audit_read on audit_event for select
  using (tenant_id = app.tenant_id()
         and (actor_id = app.account_id() or cardinality((select app.admin_reach())) > 0));
