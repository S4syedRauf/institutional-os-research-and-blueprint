/**
 * platform-api.ts — the PlatformApi interface, free of React and of path aliases.
 * ----------------------------------------------------------------------------
 * Split out of api.ts so that the HTTP adapter, the shared contract checker and
 * the API's end-to-end test can import the contract without pulling in React or
 * the demo fixtures. api.ts re-exports these types, so pages are unaffected.
 */
import type { Account, AuditEvent, ChainVerification, OrgUnit, PersonRow, Relationship, RoleGrant, Tenant } from './types.ts';

export interface Session {
  tenant: Tenant;
  account: Account;
  displayName: string;
  grants: RoleGrant[];
}

export interface PlatformApi {
  /** Whether data comes from the demo adapter (shown as a banner). */
  readonly mode: 'demo' | 'live';
  session(): Promise<Session>;
  orgUnits(): Promise<OrgUnit[]>;
  people(): Promise<PersonRow[]>;
  accounts(): Promise<Account[]>;
  grants(): Promise<RoleGrant[]>;
  relationships(): Promise<Relationship[]>;
  auditEvents(): Promise<AuditEvent[]>;
  verifyAuditChain(): Promise<ChainVerification>;
}
