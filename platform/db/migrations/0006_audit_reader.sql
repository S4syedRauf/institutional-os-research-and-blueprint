-- 0006 — who may read the audit ledger (found while building W2)
--
-- 0003 documents "read: my own events, or everything if I hold an admin or auditor
-- grant", but the policy used app.admin_reach(), which does not include `auditor`.
-- The role that exists to review the ledger could not read it. app.can_read_audit()
-- is true for a currently valid admin grant or auditor grant of THIS account in
-- THIS tenant. (Scope is not applied: audit events carry no org path, so today any
-- admin or auditor reads the tenant-wide ledger. Whether campus-level admins
-- should is an open owner decision, recorded in CHANGELOG 0.5.0.)
create or replace function app.can_read_audit() returns boolean
  language sql stable security definer set search_path = public, app as
$$
  select exists (
    select 1
    from role_grant g
    join account a on a.id = g.account_id
    where g.account_id = app.account_id()
      and g.tenant_id  = app.tenant_id()
      and a.tenant_id  = app.tenant_id()
      and not a.disabled
      and g.role in ('group_admin', 'institution_admin', 'campus_admin', 'it_admin', 'auditor')
      and g.valid_from <= now()
      and (g.valid_to is null or g.valid_to > now())
  )
$$;
alter function app.can_read_audit() owner to ios_definer;
revoke all on function app.can_read_audit() from public;
grant execute on function app.can_read_audit() to ios_app;

drop policy audit_read on audit_event;
create policy audit_read on audit_event for select
  using (tenant_id = app.tenant_id()
         and (actor_id = app.account_id() or (select app.can_read_audit())));
