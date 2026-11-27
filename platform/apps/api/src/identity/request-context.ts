import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

export type AccountKind = 'staff' | 'guardian' | 'student' | 'support' | 'service';

/**
 * Who is calling, as established by the database. Built ONLY from
 * app.resolve_account(iss, sub) after the token's signature was verified;
 * never from a claim, header, query or body field.
 */
export interface RequestContext {
  readonly tenantId: string;
  readonly accountId: string;
  readonly kind: AccountKind;
}

export type RequestWithContext = FastifyRequest & { requestContext?: RequestContext };

/** `@Ctx()` injects the verified RequestContext into a handler. */
export const Ctx = createParamDecorator((_data: unknown, host: ExecutionContext): RequestContext => {
  const ctx = host.switchToHttp().getRequest<RequestWithContext>().requestContext;
  if (!ctx) {
    // A protected handler reached without the guard: a programming error, fail closed.
    throw new Error('request context missing on a protected route');
  }
  return ctx;
});
