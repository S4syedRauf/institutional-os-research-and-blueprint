import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { FastifyReply } from 'fastify';

/** One error shape everywhere: { error: { code, message, details? } }. No stack traces, no internals. */
export interface ErrorBody { error: { code: string; message: string; details?: unknown } }

const CODES: Record<number, { code: string; message: string }> = {
  400: { code: 'BAD_REQUEST', message: 'Bad request' },
  401: { code: 'UNAUTHENTICATED', message: 'Authentication required' },
  403: { code: 'FORBIDDEN', message: 'Forbidden' },
  404: { code: 'NOT_FOUND', message: 'Not found' },
  405: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' },
  409: { code: 'CONFLICT', message: 'Conflict' },
  413: { code: 'PAYLOAD_TOO_LARGE', message: 'Payload too large' },
  422: { code: 'VALIDATION_ERROR', message: 'Validation failed' },
  429: { code: 'RATE_LIMITED', message: 'Too many requests' },
  503: { code: 'UNAVAILABLE', message: 'Service unavailable' },
};

@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly log = new Logger('Http');

  catch(exception: unknown, host: ArgumentsHost): void {
    const reply = host.switchToHttp().getResponse<FastifyReply>();
    const status = statusOf(exception);
    const known = CODES[status];
    if (status >= 500 && status !== 503) this.log.error(`unhandled error: ${exception instanceof Error ? exception.name : 'unknown'}`);

    // Always a fresh object: `details` is attached below and must never leak into the next request.
    const body: ErrorBody = {
      error: known ? { ...known } : status >= 500
        ? { code: 'INTERNAL', message: 'Internal error' }
        : { code: 'BAD_REQUEST', message: 'Bad request' },
    };
    if (status === 422 && exception instanceof HttpException) {
      const res = exception.getResponse();
      if (typeof res === 'object') body.error.details = res;
    }
    if (status === 401) void reply.header('www-authenticate', 'Bearer');
    void reply.status(status).send(body);
  }
}

function statusOf(e: unknown): number {
  if (e instanceof HttpException) return e.getStatus();
  const db = pgStatus(e);
  if (db) return db;
  const s = (e as { statusCode?: unknown }).statusCode; // Fastify-native errors (413, 400 parse errors, ...)
  return typeof s === 'number' && s >= 400 && s < 600 ? s : 500;
}

/**
 * PostgreSQL refusals become client errors; the driver message (which can name
 * tables, columns and values) is never sent. Foreign and absent references share
 * one code, so the response is not an existence oracle.
 *   42501 row-level security / privilege -> 403     23505 unique -> 409
 *   23503 reference, 23502 not null, 23514 check, 22xxx data exceptions -> 422
 */
function pgStatus(e: unknown): number | undefined {
  if (typeof e !== 'object' || e === null || !('severity' in e)) return undefined; // pg DatabaseError only
  const code = (e as { code?: unknown }).code;
  if (typeof code !== 'string') return undefined;
  if (code === '42501') return 403;
  if (code === '23505') return 409;
  if (code === '23503' || code === '23502' || code === '23514' || code.startsWith('22')) return 422;
  return undefined;
}
