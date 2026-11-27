/**
 * Data-access types — the web console's view of the Gate 0 schema.
 * ----------------------------------------------------------------------------
 * Mirrors platform/db/migrations/0002_tenancy_identity_authz.sql and
 * 0003_audit.sql one-to-one (snake_case columns → camelCase fields). Enum
 * unions are copied from the SQL `create type` statements; keep them in sync
 * when a migration changes an enum (the API contract tests will enforce it
 * once apps/api exists, see tasks/todo.md T4–T5).
 * Customise: nothing here is UI-specific; pages import these types only.
 */

/** org_kind */
export type OrgKind = 'group' | 'institution' | 'campus' | 'unit';
/** account_kind */
export type AccountKind = 'staff' | 'guardian' | 'student' | 'support' | 'service';
/** role_name */
export type RoleName =
  | 'group_admin'
  | 'institution_admin'
  | 'campus_admin'
  | 'it_admin'
  | 'principal'
  | 'bursar'
  | 'teacher'
  | 'office_staff'
  | 'warden'
  | 'auditor';
/** relation_name */
export type RelationName = 'guardian_of' | 'teacher_of' | 'warden_of' | 'mentor_of' | 'designated_lead_for';

export interface Tenant {
  id: string;
  name: string;
  /** Short label used in the header, e.g. "Sunrise Trust". */
  shortName: string;
}

/** org_unit — `path` is the ltree label path, e.g. `sunrise.sps.hyd_main`. */
export interface OrgUnit {
  id: string;
  parentId: string | null;
  kind: OrgKind;
  name: string;
  path: string;
}

/** person — `dateOfBirth` is classified *restricted* (ADR-0002, T7). */
export interface Person {
  id: string;
  orgPath: string;
  givenName: string;
  familyName: string;
  dateOfBirth: string | null;
  createdAt: string;
}

/** account — one login identity (OIDC issuer + subject). */
export interface Account {
  id: string;
  issuer: string;
  subject: string;
  kind: AccountKind;
  personId: string | null;
  email: string;
  disabled: boolean;
  createdAt: string;
}

/** role_grant — role @ scope_path within a validity window. */
export interface RoleGrant {
  id: string;
  accountId: string;
  role: RoleName;
  scopePath: string;
  validFrom: string;
  validTo: string | null;
  createdAt: string;
}

/** relationship — <subject person> <relation> <object person>. */
export interface Relationship {
  id: string;
  subjectPersonId: string;
  relation: RelationName;
  objectPersonId: string;
  validFrom: string;
  validTo: string | null;
  provenance: string;
}

/** audit_event — hashes are lowercase hex in the API (bytea in SQL). */
export interface AuditEvent {
  seq: number;
  occurredAt: string;
  actorId: string | null;
  action: string;
  objectType: string;
  objectId: string | null;
  purpose: string | null;
  detail: Record<string, unknown>;
  prevHash: string | null;
  hash: string;
}

/** Result of app.verify_audit_chain(tenant). */
export interface ChainVerification {
  ok: boolean;
  checked: number;
  /** First sequence number whose hash or link does not match, if any. */
  brokenAtSeq: number | null;
  verifiedAt: string;
}

/** Person joined with the account kinds that point at them (directory rows). */
export interface PersonRow extends Person {
  kinds: AccountKind[];
  email: string | null;
  orgName: string;
}
