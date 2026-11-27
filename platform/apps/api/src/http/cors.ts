import type { FastifyInstance } from 'fastify';

/**
 * Cross-origin access for the web console, OFF unless an exact origin is listed
 * (CORS_ORIGINS). Rules, each with a test in test/cors.test.ts:
 *  - exact string match only: no wildcard, no suffix match, no reflection of an unlisted origin;
 *  - the API uses a bearer header, never cookies, so credentials are never allowed;
 *  - a preflight is answered here (before routing and auth) and only for the methods and
 *    headers the console uses; anything else is 403;
 *  - `Vary: Origin` on every response so caches cannot serve one origin's answer to another.
 */
const METHODS = ['GET', 'POST'];
const HEADERS = ['authorization', 'content-type'];

export function registerCors(app: FastifyInstance, origins: readonly string[]): void {
  const allowed = new Set(origins);

  app.addHook('onRequest', async (req, reply) => {
    const origin = req.headers.origin;
    const wantsMethod = req.headers['access-control-request-method'];
    if (req.method !== 'OPTIONS' || origin === undefined || wantsMethod === undefined) return; // not a preflight
    const wantsHeaders = String(req.headers['access-control-request-headers'] ?? '')
      .split(',').map((h) => h.trim().toLowerCase()).filter(Boolean);
    const ok = allowed.has(origin) && METHODS.includes(String(wantsMethod).toUpperCase()) && wantsHeaders.every((h) => HEADERS.includes(h));
    if (!ok) return reply.code(403).send({ error: { code: 'FORBIDDEN', message: 'Forbidden' } });
    return reply
      .code(204)
      .header('access-control-allow-methods', METHODS.join(', '))
      .header('access-control-allow-headers', 'Authorization, Content-Type')
      .header('access-control-max-age', '600')
      .send();
  });

  app.addHook('onSend', async (req, reply, payload) => {
    void reply.header('vary', 'Origin');
    const origin = req.headers.origin;
    if (origin !== undefined && allowed.has(origin)) void reply.header('access-control-allow-origin', origin);
    return payload;
  });
}
