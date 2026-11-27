-- 0009 Audit anchor: verify from the anchored row INCLUSIVE (T-1.4 close-out, ADR-0012)
--
-- 0008's app.verify_audit_chain_from(tenant, after_seq, anchor_hash) starts AFTER the anchored seq. That
-- leaves a hole the review named: an edit to the HEAD row with its hash column untouched is never
-- re-derived, because nothing walks that row. The fix used in 0008's producer was a full genesis walk every
-- hour, which is O(all rows) per tenant per hour — untenable at a million audit events.
--
-- This adds the missing primitive: verify the anchored row ITSELF, then walk forward.
--   app.verify_audit_from_head(tenant, seq, anchored_hash)
--     * row at `seq` must exist,
--     * digest(row.prev_hash || app.audit_canonical(row)) must equal anchored_hash,
--     * then every later row must chain from it (seq continuity, prev_hash, hash).
--   Returns the first broken seq, or null. seq = 0 means "from genesis" and is equivalent to
--   app.verify_audit_chain_from(tenant, 0, '\x').
--
-- Cost: hourly = O(rows since the anchor + 1); the full genesis walk stays available for a daily schedule.
-- Nothing else changes; the 0008 functions keep their signatures and grants.

create or replace function app.verify_audit_from_head(p_tenant uuid, p_seq bigint, p_anchored_hash bytea)
  returns bigint
  language plpgsql stable security definer set search_path = public, app as
$$
declare
  e audit_event;
  prev bytea;
  expected_seq bigint;
begin
  if coalesce(p_seq, 0) = 0 then
    -- Genesis: no anchored row to re-derive, so this is exactly the 0008 walk.
    return app.verify_audit_chain_from(p_tenant, 0, '\x'::bytea);
  end if;

  select * into e from audit_event where tenant_id = p_tenant and seq = p_seq;
  if not found then
    return p_seq; -- the anchored row is gone: the first thing that is broken is the anchor itself
  end if;
  -- The row's own content must still hash to what was anchored, using the prev_hash the row stores.
  if e.hash is distinct from p_anchored_hash
     or e.hash <> digest(coalesce(e.prev_hash, '\x'::bytea) || app.audit_canonical(e), 'sha256') then
    return p_seq;
  end if;

  prev := e.hash;
  expected_seq := e.seq + 1;
  for e in select * from audit_event
            where tenant_id = p_tenant and seq > p_seq
            order by seq loop
    if e.seq <> expected_seq
       or e.prev_hash is distinct from prev
       or e.hash <> digest(prev || app.audit_canonical(e), 'sha256') then
      return e.seq;
    end if;
    prev := e.hash;
    expected_seq := expected_seq + 1;
  end loop;
  return null;
end
$$;

alter function app.verify_audit_from_head(uuid, bigint, bytea) owner to ios_definer;
revoke all on function app.verify_audit_from_head(uuid, bigint, bytea) from public;
grant execute on function app.verify_audit_from_head(uuid, bigint, bytea) to ios_anchor;
revoke execute on function app.verify_audit_from_head(uuid, bigint, bytea) from ios_app;
