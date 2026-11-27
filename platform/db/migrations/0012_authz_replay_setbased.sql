-- 0012_authz_replay_setbased.sql — A2 / ADR-0015: replay the ledger in one pass, not one row at a time.
--
-- Migration 0010's app.authz_replay() looped over every event and called jsonb_set() on a growing object, so its
-- cost grew with (distinct rows x events per row): measured 3.5 s at 2M events over 661 rows, and it did not finish
-- in 20 minutes at 110,000 distinct rows. The anchor workflow reconciles BEFORE signing, and the restore drill
-- reconciles after restoring, so that cost was a wall in front of any real tenant.
--
-- The state a ledger implies is "the last event per row". That is a fold, and a fold is one statement:
-- DISTINCT ON (object_type, object_id) ... ORDER BY ..., seq DESC, then drop the rows whose last event is a delete.
-- Same signature, same columns, same ordering contract (the caller sorts). The quadratic version survives as a
-- test-only oracle (db/test/sql/authz_replay_oracle.sql) so the rewrite is checked against the thing it replaced.

-- ---------------------------------------------------------------- 1. the index the fold needs
-- Without it the DISTINCT ON sorts the tenant's whole event history; with it the planner walks the events already
-- ordered by (object_type, object_id, seq desc) and takes the first row of each group. Partial, because the fold only
-- ever reads authz.row.* events: the application's own events (grant.created, …) never enter the replay.
create index if not exists audit_event_authz_fold_idx
    on audit_event (tenant_id, object_type, object_id, seq desc)
 where action like 'authz.row.%';

-- ---------------------------------------------------------------- 2. the fold
create or replace function app.authz_replay(p_tenant uuid, p_to_seq bigint)
  returns table (tbl text, row_id text, doc jsonb)
  language sql stable security definer set search_path = public, app as
$$
  with last_event as (
    select distinct on (e.object_type, e.object_id)
           e.action, e.object_type, e.object_id, e.detail
      from audit_event e
     where e.tenant_id = p_tenant
       and e.seq <= p_to_seq
       and e.action like 'authz.row.%'
     order by e.object_type, e.object_id, e.seq desc
  )
  select le.object_type, le.object_id, le.detail -> 'after'
    from last_event le
   where le.action <> 'authz.row.delete'
$$;
alter function app.authz_replay(uuid, bigint) owner to ios_definer;

-- The digest function is unchanged in behaviour: it reads app.authz_replay(), which is the point of keeping the
-- signature. Re-stated here only so the owner and the grants are explicit after the replacement.
alter function app.authz_replay_digest(uuid, bigint) owner to ios_definer;
