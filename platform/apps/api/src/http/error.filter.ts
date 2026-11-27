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

    const body: ErrorBody = {
      error: known ?? (status >= 500
        ? { code: 'INTERNAL', message: 'Internal error' }
        : { code: 'BAD_REQUEST', message: 'Bad request' }),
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
  const s = (e as { statusCode?: unknown }).statusCode; // Fastify-native errors (413, 400 parse errors, ...)
  return typeof s === 'number' && s >= 400 && s < 600 ? s : 500;
}
