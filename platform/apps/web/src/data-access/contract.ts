/**
 * contract.ts — shape contract every PlatformApi adapter must satisfy.
 * ----------------------------------------------------------------------------
 * Plain-throw checks with no test-framework import, so the SAME contract runs
 * against the demo adapter (web tests, Vitest 4) and against the HTTP adapter
 * talking to the real apps/api (API e2e test, Vitest 3). If the server and the
 * console drift apart, this is where it fails.
 */
import type { PlatformApi } from './platform-api.ts';

const fail = (what: string, v: unknown): never => {
  throw new Error(`contract: ${what} (got ${JSON.stringify(v)?.slice(0, 120)})`);
};
const str = (what: string, v: unknown) => { if (typeof v !== 'string' || v === '') fail(`${what} must be a non-empty string`, v); };
const strOrNull = (what: string, v: unknown) => { if (v !== null && (typeof v !== 'string' || v === '')) fail(`${what} must be string|null`, v); };
const bool = (what: string, v: unknown) => { if (typeof v !== 'boolean') fail(`${what} must be boolean`, v); };
const oneOf = (what: string, v: unknown, set: readonly string[]) => { if (!set.includes(v as string)) fail(`${what} must be one of ${set.join('|')}`, v); };
const arr = <T>(what: string, v: unknown): T[] => { if (!Array.isArray(v)) fail(`${what} must be an array`, v); return v as T[]; };

export const ORG_KINDS = ['group', 'institution', 'campus', 'unit'] as const;
export const ACCOUNT_KINDS = ['staff', 'guardian', 'student', 'support', 'service'] as const;
export const ROLES = ['group_admin', 'institution_admin', 'campus_admin', 'it_admin', 'principal', 'bursar', 'teacher', 'office_staff', 'warden', 'auditor'] as const;
export const RELATIONS = ['guardian_of', 'teacher_of', 'warden_of', 'mentor_of', 'designated_lead_for'] as const;

/** Throws a descriptive Error on the first violation. `canAudit` = whether the caller may read the ledger. */
export const assertPlatformContract = async (api: PlatformApi, opts: { canAudit: boolean }): Promise<void> => {
  oneOf('mode', api.mode, ['demo', 'live']);

  const me = await api.session();
  str('session.account.id', me.account?.id);
  str('session.tenant.id', me.tenant?.id);
  arr('session.grants', me.grants);

  for (const o of arr<Awaited<ReturnType<PlatformApi['orgUnits']>>[number]>('orgUnits', await api.orgUnits())) {
    str('orgUnit.id', o.id); strOrNull('orgUnit.parentId', o.parentId); oneOf('orgUnit.kind', o.kind, ORG_KINDS); str('orgUnit.name', o.name); str('orgUnit.path', o.path);
  }
  for (const p of arr<Awaited<ReturnType<PlatformApi['people']>>[number]>('people', await api.people())) {
    str('person.id', p.id); str('person.givenName', p.givenName); str('person.familyName', p.familyName); str('person.orgPath', p.orgPath);
    // restricted field: a LIVE adapter may not hand a birth date to the console before T7 classification exists
    // (the fictional demo tenant is allowed to show one)
    if (api.mode === 'live' && p.dateOfBirth !== null) fail('person.dateOfBirth must be null (restricted until T7)', p.dateOfBirth);
  }
  for (const a of arr<Awaited<ReturnType<PlatformApi['accounts']>>[number]>('accounts', await api.accounts())) {
    str('account.id', a.id); str('account.issuer', a.issuer); str('account.subject', a.subject); oneOf('account.kind', a.kind, ACCOUNT_KINDS); strOrNull('account.personId', a.personId); bool('account.disabled', a.disabled);
    if (typeof a.email !== 'string') fail('account.email must be a string', a.email);
  }
  for (const g of arr<Awaited<ReturnType<PlatformApi['grants']>>[number]>('grants', await api.grants())) {
    str('grant.id', g.id); str('grant.accountId', g.accountId); oneOf('grant.role', g.role, ROLES); str('grant.scopePath', g.scopePath); str('grant.validFrom', g.validFrom); strOrNull('grant.validTo', g.validTo);
  }
  for (const r of arr<Awaited<ReturnType<PlatformApi['relationships']>>[number]>('relationships', await api.relationships())) {
    str('relationship.id', r.id); oneOf('relationship.relation', r.relation, RELATIONS);
  }

  if (!opts.canAudit) return;
  const events = arr<Awaited<ReturnType<PlatformApi['auditEvents']>>[number]>('auditEvents', await api.auditEvents());
  for (const e of events) {
    if (!Number.isInteger(e.seq)) fail('audit.seq must be an integer', e.seq);
    str('audit.action', e.action); str('audit.objectType', e.objectType);
    if (!/^[0-9a-f]{64}$/.test(e.hash)) fail('audit.hash must be 64 hex chars', e.hash);
  }
  const v = await api.verifyAuditChain();
  bool('verification.ok', v.ok);
};
