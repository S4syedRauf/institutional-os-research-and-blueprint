-- 0005 — tenant-scoped references (T5 red-team finding, SPEC-authz-http §4)
--
-- Foreign-key checks run without row-level security, so a plain
-- `references person(id)` lets a row in tenant A point at a person (or account)
-- of tenant B. That is a cross-tenant reference and an existence oracle for B's
-- ids. Every reference between tenant-owned tables becomes a composite
-- (tenant_id, id) key, so the database itself refuses a cross-tenant link.
--
-- The migration fails loudly (the ADD CONSTRAINT validates existing rows) if a
-- cross-tenant reference already exists; it never rewrites data.

alter table person  add constraint person_tenant_id_id_key  unique (tenant_id, id);
alter table account add constraint account_tenant_id_id_key unique (tenant_id, id);

-- role_grant -> account
alter table role_grant drop constraint role_grant_account_id_fkey;
alter table role_grant add constraint role_grant_account_same_tenant
  foreign key (tenant_id, account_id) references account (tenant_id, id);

-- relationship -> person (both ends)
alter table relationship drop constraint relationship_subject_person_id_fkey;
alter table relationship drop constraint relationship_object_person_id_fkey;
alter table relationship add constraint relationship_subject_same_tenant
  foreign key (tenant_id, subject_person_id) references person (tenant_id, id);
alter table relationship add constraint relationship_object_same_tenant
  foreign key (tenant_id, object_person_id) references person (tenant_id, id);

-- account -> person (nullable: MATCH SIMPLE skips the check when person_id is null)
alter table account drop constraint account_person_id_fkey;
alter table account add constraint account_person_same_tenant
  foreign key (tenant_id, person_id) references person (tenant_id, id);

-- ---------------------------------------------------------------- relationship visibility
-- Before: a relationship was visible whenever its OBJECT person was visible.
-- A guardian can see their child, so they also saw every other guardian of that
-- child (custody / safeguarding risk). Now: visible if the object person is in
-- the caller's org REACH (staff), or the caller is the subject of the link.
-- Guardians, who have no reach, see only their own links.
drop policy relationship_read on relationship;
create policy relationship_read on relationship for select
  using (tenant_id = app.tenant_id()
         and (exists (select 1 from person p
                      where p.id = relationship.object_person_id
                        and (select app.reach()) @> p.org_path)
              or subject_person_id = (select a.person_id from account a where a.id = app.account_id())));
