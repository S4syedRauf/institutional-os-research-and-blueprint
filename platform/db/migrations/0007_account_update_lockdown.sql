-- 0007 — T-0.1: close the account self-relink escalation (audit finding F1).
--
-- Before: ios_app had table-level UPDATE on account, and policy account_update
-- (0002) let ANY admin update ANY column of ANY account in the tenant. A campus
-- admin could set account.person_id of their own account to a guardian's person
-- on another campus; person_read ("my own person") then exposed that person and,
-- through relationship visibility, that guardian's children.
--
-- After:
--   * ios_app may UPDATE exactly one column of account: "disabled".
--     Identity linkage (person_id, issuer, subject, kind, tenant_id) is not
--     writable by the application role at all. Re-linking becomes a deliberate
--     owner/migration action until an audited, reviewed route exists.
--   * The row policy is narrowed (never widened): the target must not be the
--     caller's own account, and the target must hold a grant inside the caller's
--     admin reach (the same rule account_read uses for other people's accounts).
--
-- No existing policy is weakened. No account-update HTTP route is added.

revoke update on account from ios_app;
grant update (disabled) on account to ios_app;

drop policy account_update on account;
create policy account_update on account for update
  using (tenant_id = app.tenant_id()
         and id <> app.account_id()
         and exists (select 1 from role_grant g
                     where g.account_id = account.id
                       and g.tenant_id = account.tenant_id
                       and (select app.admin_reach()) @> g.scope_path))
  with check (tenant_id = app.tenant_id()
              and id <> app.account_id());
