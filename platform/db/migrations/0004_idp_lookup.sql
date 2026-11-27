-- 0004: pre-login issuer lookup (T4)
--
-- To verify a bearer token the API must know which audience the token's issuer
-- is registered with. That lookup happens BEFORE a tenant context exists, and
-- tenant_idp is (correctly) invisible without one. This function is the single,
-- narrow exception, like app.resolve_account: one exact issuer in, one audience
-- out, nothing else. It cannot list issuers or reveal which tenant owns one.

create or replace function app.idp_audience(p_issuer text)
  returns text
  language sql stable security definer set search_path = public, app as
$$
  select i.audience from tenant_idp i where i.issuer = p_issuer
$$;

alter function app.idp_audience(text) owner to ios_definer;
revoke all on function app.idp_audience(text) from public;
grant execute on function app.idp_audience(text) to ios_app;
