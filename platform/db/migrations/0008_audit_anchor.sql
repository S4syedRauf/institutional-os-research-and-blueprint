-- 0008 Audit anchor (module: audit — ADR-0012)
--
-- The hash chain detects a rewrite by anyone who cannot recompute every later
-- hash. A superuser can. The only defence is to publish the head of each
-- tenant's chain somewhere the database cannot rewrite, and to compare later.
--
-- This migration adds the narrow read surface that producer and verifier need:
--   ios_anchor            NOLOGIN. Cannot read a single audit row, cannot log
--                         in, owns nothing. It may execute three functions:
--                           app.audit_heads()                    heads per tenant
--                           app.audit_hash_at(tenant, seq)        one hash
--                           app.verify_audit_chain_from(...)      incremental verify
--                         The API role (ios_app) may execute NONE of them:
--                         reading chain heads is not an application privilege.
--   app.audit_heads()     SECURITY DEFINER (ios_definer, BYPASSRLS) because
--                         audit_event is FORCE RLS and ios_anchor holds no grant.
--   verify_audit_chain_from(tenant, after_seq, anchor_hash)
--                         Verifies seq > after_seq starting from an externally
--                         anchored hash. With (0, '\x') it verifies from genesis.
--                         Returns the first broken seq, or null. It never
--                         returns row content: canonical rows stay inside.
-- No table, column or policy is changed. Nothing is granted to PUBLIC.

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'ios_anchor') then
    create role ios_anchor nologin nobypassrls nosuperuser nocreatedb nocreaterole;
  end if;
end
$$;

grant usage on schema app to ios_anchor;

-- Heads: one row per tenant that has at least one event.
create or replace function app.audit_heads()
  returns table (tenant_id uuid, seq bigint, hash bytea, occurred_at timestamptz)
  language sql stable security definer set search_path = public, app as
$$
  select e.tenant_id, e.seq, e.hash, e.occurred_at
    from audit_event e
    join (select tenant_id, max(seq) as seq from audit_event group by tenant_id) m
      on m.tenant_id = e.tenant_id and m.seq = e.seq
   order by e.tenant_id
$$;

-- The hash that was anchored at a given seq, or null if that seq does not exist.
-- This is how a verifier asks "is the row I anchored still the row I anchored?"
-- without being able to read the row.
create or replace function app.audit_hash_at(p_tenant uuid, p_seq bigint)
  returns bytea
  language sql stable security definer set search_path = public, app as
$$
  select e.hash from audit_event e where e.tenant_id = p_tenant and e.seq = p_seq
$$;

-- Incremental verification from an externally held anchor. Returns the first
-- broken seq (missing seq, prev_hash mismatch, or hash mismatch), or null.
create or replace function app.verify_audit_chain_from(p_tenant uuid, p_after_seq bigint, p_anchor_hash bytea)
  returns bigint
  language plpgsql stable security definer set search_path = public, app as
$$
declare
  e audit_event;
  prev bytea := coalesce(p_anchor_hash, '\x'::bytea);
  expected_seq bigint := coalesce(p_after_seq, 0) + 1;
begin
  for e in select * from audit_event
            where tenant_id = p_tenant and seq > coalesce(p_after_seq, 0)
            order by seq loop
    if e.seq <> expected_seq
       or e.prev_hash is distinct from (case when expected_seq = 1 then null else prev end)
       or e.hash <> digest(prev || app.audit_canonical(e), 'sha256') then
      return e.seq;
    end if;
    prev := e.hash;
    expected_seq := expected_seq + 1;
  end loop;
  return null;
end
$$;

alter function app.audit_heads() owner to ios_definer;
alter function app.audit_hash_at(uuid, bigint) owner to ios_definer;
alter function app.verify_audit_chain_from(uuid, bigint, bytea) owner to ios_definer;

-- Default-deny, then one explicit grant. PUBLIC must not inherit execute, and
-- ios_app (which has a login) must never be able to read chain heads.
revoke all on function app.audit_heads() from public;
revoke all on function app.audit_hash_at(uuid, bigint) from public;
revoke all on function app.verify_audit_chain_from(uuid, bigint, bytea) from public;
grant execute on function app.audit_heads() to ios_anchor;
grant execute on function app.audit_hash_at(uuid, bigint) to ios_anchor;
grant execute on function app.verify_audit_chain_from(uuid, bigint, bytea) to ios_anchor;

-- Stated explicitly rather than left to inheritance: the API role may not call
-- any of them, even though it may verify its own chain via app.verify_audit_chain.
revoke execute on function app.audit_heads() from ios_app;
revoke execute on function app.audit_hash_at(uuid, bigint) from ios_app;
revoke execute on function app.verify_audit_chain_from(uuid, bigint, bytea) from ios_app;
