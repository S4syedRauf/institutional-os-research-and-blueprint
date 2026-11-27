/**
 * Demo fixtures — one tenant ("Sunrise Education Trust") shaped exactly like
 * the Gate 0 schema and the integration-test seed (platform/db/test/seed.ts):
 * a group with a school (two campuses) and a degree college, staff with
 * scoped role grants, guardians linked to their children, and a vendor
 * support account with **no** grant (it must see nothing once the API is live).
 * ----------------------------------------------------------------------------
 * Used by the mock adapter (./mockApi.ts) until apps/api serves the same
 * shapes (tasks/todo.md T4–T5). Names are fictional; e-mail uses the reserved
 * `.example` TLD. Customise: add rows here; ids are deterministic so tests can
 * reference them.
 */
import type { Account, AccountKind, OrgUnit, Person, Relationship, RoleGrant, RoleName, Tenant } from './types';

/** Deterministic UUID v4-shaped ids: uid('p', 7) → 00000000-0000-4000-8000-p00000000007 */
const uid = (prefix: 'o' | 'p' | 'a' | 'g' | 'r', n: number) => {
  const tag = { o: '1', p: '2', a: '3', g: '4', r: '5' }[prefix];
  return `00000000-0000-4000-8000-${tag}${String(n).padStart(11, '0')}`;
};

export const TENANT: Tenant = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Sunrise Education Trust',
  shortName: 'Sunrise Trust',
};

export const ISSUER = 'https://sso.sunrise.example/realms/sunrise';

/* ── Organisation (ltree paths) ───────────────────────────────────────── */
export const ORG_UNITS: OrgUnit[] = [
  { id: uid('o', 1), parentId: null, kind: 'group', name: 'Sunrise Education Trust', path: 'sunrise' },
  { id: uid('o', 2), parentId: uid('o', 1), kind: 'institution', name: 'Sunrise Public School', path: 'sunrise.sps' },
  { id: uid('o', 3), parentId: uid('o', 2), kind: 'campus', name: 'Hyderabad Main Campus', path: 'sunrise.sps.hyd_main' },
  { id: uid('o', 4), parentId: uid('o', 3), kind: 'unit', name: 'Primary Wing', path: 'sunrise.sps.hyd_main.primary' },
  { id: uid('o', 5), parentId: uid('o', 3), kind: 'unit', name: 'Secondary Wing', path: 'sunrise.sps.hyd_main.secondary' },
  { id: uid('o', 6), parentId: uid('o', 2), kind: 'campus', name: 'Kukatpally Campus', path: 'sunrise.sps.kukatpally' },
  { id: uid('o', 7), parentId: uid('o', 1), kind: 'institution', name: 'Sunrise Degree College', path: 'sunrise.sdc' },
  { id: uid('o', 8), parentId: uid('o', 7), kind: 'campus', name: 'Gachibowli Campus', path: 'sunrise.sdc.gachibowli' },
  { id: uid('o', 9), parentId: uid('o', 8), kind: 'unit', name: 'Department of Science', path: 'sunrise.sdc.gachibowli.science' },
  { id: uid('o', 10), parentId: uid('o', 8), kind: 'unit', name: 'Department of Commerce', path: 'sunrise.sdc.gachibowli.commerce' },
];

/* ── People, accounts and grants ──────────────────────────────────────── */
interface Seed {
  given: string;
  family: string;
  org: string;
  kind: AccountKind;
  dob?: string;
  email?: string;
  roles?: Array<[RoleName, string]>;
}

const SEEDS: Seed[] = [
  // Staff
  { given: 'Asha', family: 'Rao', org: 'sunrise', kind: 'staff', email: 'asha.rao@sunrise.example', roles: [['group_admin', 'sunrise']] },
  { given: 'Lakshmi', family: 'Narayanan', org: 'sunrise.sps', kind: 'staff', email: 'lakshmi.n@sunrise.example', roles: [['principal', 'sunrise.sps']] },
  { given: 'Kavita', family: 'Shah', org: 'sunrise.sdc', kind: 'staff', email: 'kavita.shah@sunrise.example', roles: [['principal', 'sunrise.sdc'], ['institution_admin', 'sunrise.sdc']] },
  { given: 'Ravi', family: 'Kumar', org: 'sunrise.sps.hyd_main', kind: 'staff', email: 'ravi.kumar@sunrise.example', roles: [['bursar', 'sunrise.sps.hyd_main']] },
  { given: 'Meena', family: 'Iyer', org: 'sunrise.sps.hyd_main.primary', kind: 'staff', email: 'meena.iyer@sunrise.example', roles: [['teacher', 'sunrise.sps.hyd_main.primary']] },
  { given: 'Farhan', family: 'Ali', org: 'sunrise.sps.hyd_main.secondary', kind: 'staff', email: 'farhan.ali@sunrise.example', roles: [['teacher', 'sunrise.sps.hyd_main.secondary']] },
  { given: 'Joseph', family: 'Mathew', org: 'sunrise', kind: 'staff', email: 'joseph.mathew@sunrise.example', roles: [['it_admin', 'sunrise']] },
  { given: 'Priya', family: 'Sharma', org: 'sunrise.sps.kukatpally', kind: 'staff', email: 'priya.sharma@sunrise.example', roles: [['office_staff', 'sunrise.sps.kukatpally'], ['campus_admin', 'sunrise.sps.kukatpally']] },
  { given: 'Sana', family: 'Begum', org: 'sunrise.sdc.gachibowli', kind: 'staff', email: 'sana.begum@sunrise.example', roles: [['warden', 'sunrise.sdc.gachibowli']] },
  { given: 'Vikram', family: 'Desai', org: 'sunrise.sdc.gachibowli.science', kind: 'staff', email: 'vikram.desai@sunrise.example', roles: [['teacher', 'sunrise.sdc.gachibowli.science']] },
  { given: 'Nandini', family: 'Ghosh', org: 'sunrise', kind: 'staff', email: 'nandini.ghosh@sunrise.example', roles: [['auditor', 'sunrise']] },
  // Guardians
  { given: 'Imran', family: 'Khan', org: 'sunrise.sps.hyd_main', kind: 'guardian', email: 'imran.khan@mail.example' },
  { given: 'Divya', family: 'Reddy', org: 'sunrise.sps.hyd_main', kind: 'guardian', email: 'divya.reddy@mail.example' },
  { given: 'Suresh', family: 'Babu', org: 'sunrise.sps.kukatpally', kind: 'guardian', email: 'suresh.babu@mail.example' },
  { given: 'Anita', family: 'Menon', org: 'sunrise.sps.hyd_main', kind: 'guardian', email: 'anita.menon@mail.example' },
  // Students (school)
  { given: 'Ayaan', family: 'Khan', org: 'sunrise.sps.hyd_main.primary', kind: 'student', dob: '2016-04-12' },
  { given: 'Zara', family: 'Khan', org: 'sunrise.sps.hyd_main.secondary', kind: 'student', dob: '2012-09-03' },
  { given: 'Aarav', family: 'Reddy', org: 'sunrise.sps.hyd_main.primary', kind: 'student', dob: '2017-01-22' },
  { given: 'Kiran', family: 'Babu', org: 'sunrise.sps.kukatpally', kind: 'student', dob: '2014-06-30' },
  { given: 'Arjun', family: 'Menon', org: 'sunrise.sps.hyd_main.secondary', kind: 'student', dob: '2011-11-18' },
  { given: 'Fatima', family: 'Syed', org: 'sunrise.sps.hyd_main.secondary', kind: 'student', dob: '2012-02-08' },
  { given: 'Rahul', family: 'Joshi', org: 'sunrise.sps.kukatpally', kind: 'student', dob: '2015-08-14' },
  { given: 'Ishita', family: 'Verma', org: 'sunrise.sps.hyd_main.primary', kind: 'student', dob: '2016-12-01' },
  // Students (college)
  { given: 'Nikhil', family: 'Varma', org: 'sunrise.sdc.gachibowli.science', kind: 'student', dob: '2006-03-27', email: 'nikhil.varma@students.sunrise.example' },
  { given: 'Sneha', family: 'Pillai', org: 'sunrise.sdc.gachibowli.commerce', kind: 'student', dob: '2005-10-09', email: 'sneha.pillai@students.sunrise.example' },
  { given: 'Omar', family: 'Farooq', org: 'sunrise.sdc.gachibowli.science', kind: 'student', dob: '2006-07-15', email: 'omar.farooq@students.sunrise.example' },
];

const CREATED = '2026-11-20T09:00:00+05:30';

export const PEOPLE: Person[] = SEEDS.map((s, i) => ({
  id: uid('p', i + 1),
  orgPath: s.org,
  givenName: s.given,
  familyName: s.family,
  dateOfBirth: s.dob ?? null,
  createdAt: CREATED,
}));

export const ACCOUNTS: Account[] = [
  ...SEEDS.map((s, i) => ({
    id: uid('a', i + 1),
    issuer: ISSUER,
    subject: `${s.given}.${s.family}`.toLowerCase(),
    kind: s.kind,
    personId: uid('p', i + 1),
    email: s.email ?? '',
    disabled: false,
    createdAt: CREATED,
  })),
  // Vendor support: an account with no person and no grant → reach is empty.
  { id: uid('a', 900), issuer: ISSUER, subject: 'vendor-support', kind: 'support', personId: null, email: 'support@vendor.example', disabled: false, createdAt: CREATED },
];

export const GRANTS: RoleGrant[] = SEEDS.flatMap((s, i) =>
  (s.roles ?? []).map(([role, scope], j) => ({
    id: uid('g', (i + 1) * 10 + j),
    accountId: uid('a', i + 1),
    role,
    scopePath: scope,
    validFrom: '2026-06-01T00:00:00+05:30',
    validTo: role === 'auditor' ? '2027-03-31T23:59:59+05:30' : null,
    createdAt: CREATED,
  })),
);

const personId = (given: string, family: string) => {
  const i = SEEDS.findIndex((s) => s.given === given && s.family === family);
  if (i < 0) throw new Error(`fixture person not found: ${given} ${family}`);
  return uid('p', i + 1);
};

const rel = (n: number, subject: string, relation: Relationship['relation'], object: string, provenance = 'admission_form'): Relationship => {
  const [sg, sf] = subject.split(' ');
  const [og, of] = object.split(' ');
  return { id: uid('r', n), subjectPersonId: personId(sg, sf), relation, objectPersonId: personId(og, of), validFrom: '2026-06-01T00:00:00+05:30', validTo: null, provenance };
};

export const RELATIONSHIPS: Relationship[] = [
  rel(1, 'Imran Khan', 'guardian_of', 'Ayaan Khan'),
  rel(2, 'Imran Khan', 'guardian_of', 'Zara Khan'),
  rel(3, 'Divya Reddy', 'guardian_of', 'Aarav Reddy'),
  rel(4, 'Suresh Babu', 'guardian_of', 'Kiran Babu'),
  rel(5, 'Anita Menon', 'guardian_of', 'Arjun Menon'),
  rel(6, 'Meena Iyer', 'teacher_of', 'Ayaan Khan', 'timetable'),
  rel(7, 'Meena Iyer', 'teacher_of', 'Aarav Reddy', 'timetable'),
  rel(8, 'Meena Iyer', 'teacher_of', 'Ishita Verma', 'timetable'),
  rel(9, 'Farhan Ali', 'teacher_of', 'Zara Khan', 'timetable'),
  rel(10, 'Farhan Ali', 'teacher_of', 'Arjun Menon', 'timetable'),
  rel(11, 'Farhan Ali', 'teacher_of', 'Fatima Syed', 'timetable'),
  rel(12, 'Sana Begum', 'warden_of', 'Nikhil Varma', 'hostel_allocation'),
  rel(13, 'Sana Begum', 'warden_of', 'Omar Farooq', 'hostel_allocation'),
  rel(14, 'Vikram Desai', 'mentor_of', 'Nikhil Varma', 'manual'),
  rel(15, 'Lakshmi Narayanan', 'designated_lead_for', 'Fatima Syed', 'manual'),
];

/** The signed-in demo account (group admin). */
export const SESSION_ACCOUNT_ID = uid('a', 1);

/* ── Gate 0 success criteria (spec/SPEC-trust-spine.md) ───────────────── */
export interface TrustCheck {
  id: string;
  title: string;
  proof: string;
  status: 'passing' | 'pending';
}

export const TRUST_CHECKS: TrustCheck[] = [
  { id: 'sc1', title: 'Tenant isolation', proof: 'Tenant B reads 0 rows of tenant A, even with identical labels', status: 'passing' },
  { id: 'sc2', title: 'Org-path scoping', proof: 'Campus bursar sees only their campus; group admin sees all', status: 'passing' },
  { id: 'sc3', title: 'Relationship access', proof: 'Guardian sees only their own children', status: 'passing' },
  { id: 'sc4', title: 'Forged context rejected', proof: 'Forged tenant or malformed context returns nothing', status: 'passing' },
  { id: 'sc5', title: 'No privilege escalation', proof: 'Upward grants and cross-campus inserts are rejected', status: 'passing' },
  { id: 'sc6', title: 'Tamper-evident audit', proof: 'Ledger is append-only; tampering is detected at the exact sequence', status: 'passing' },
  { id: 'sc7', title: 'OIDC sign-in', proof: 'Bearer token verified against the tenant issuer (T4)', status: 'pending' },
  { id: 'sc8', title: 'Effective-dated configuration', proof: 'Settings resolve “as of” any date (T6)', status: 'pending' },
  { id: 'sc9', title: 'Backup restore drill', proof: 'Independent restore in under 4 hours (T9)', status: 'pending' },
];
