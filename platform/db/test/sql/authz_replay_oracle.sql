-- db/test/sql/authz_replay_oracle.sql — TEST ONLY. Never loaded by a migration.
--
-- This is app.authz_replay() exactly as migration 0010 wrote it: a plpgsql loop that calls jsonb_set() on a growing
-- object once per event. It is kept, under its own name, so the set-based rewrite (migration 0012) can be checked
-- against the implementation it replaced on the same data — the definition of a differential test is that both
-- sides exist and disagree only when one is wrong.
--
-- It is quadratic and must never be used outside a test.
create or replace function app.authz_replay_oracle(p_tenant uuid, p_to_seq bigint)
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
alter function app.authz_replay_oracle(uuid, bigint) owner to ios_definer;
revoke all on function app.authz_replay_oracle(uuid, bigint) from public;
grant execute on function app.authz_replay_oracle(uuid, bigint) to ios_anchor;
