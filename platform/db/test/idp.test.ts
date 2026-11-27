import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { APP_URL } from './env.js';
import { seed, type Seed } from './seed.js';

let s: Seed;
const app = new pg.Pool({ connectionString: APP_URL, max: 2 });

beforeAll(async () => { s = await seed(); });
afterAll(async () => { await app.end(); });

// T4: the API must learn which audience an issuer is registered with BEFORE any
// tenant context exists (it is needed to verify the very token that creates the
// context). app.idp_audience is that single pre-login lookup.
describe('app.idp_audience (pre-login issuer lookup)', () => {
  it('returns the registered audience for a trusted issuer with no tenant context', async () => {
    const { rows } = await app.query('select app.idp_audience($1) as audience', [s.issuerA]);
    expect(rows[0].audience).toBe('institution-os');
  });

  it('returns null for an issuer nobody registered', async () => {
    const { rows } = await app.query('select app.idp_audience($1) as audience', ['https://evil.example/realm']);
    expect(rows[0].audience).toBeNull();
  });

  it('cannot be used to enumerate: the table stays invisible without context, the function takes one exact issuer', async () => {
    const direct = await app.query('select * from tenant_idp');
    expect(direct.rows).toHaveLength(0);
    // a pattern is not a match
    const { rows } = await app.query('select app.idp_audience($1) as audience', ['https://idp.test/realms/%']);
    expect(rows[0].audience).toBeNull();
  });

  it('is not callable by PUBLIC-only roles beyond ios_app (execute is granted explicitly)', async () => {
    const { rows } = await app.query(
      `select has_function_privilege('public', 'app.idp_audience(text)', 'execute') as pub`);
    expect(rows[0].pub).toBe(false);
  });
});
