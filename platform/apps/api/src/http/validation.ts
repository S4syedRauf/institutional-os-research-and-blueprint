import { UnprocessableEntityException } from '@nestjs/common';
import type { z } from 'zod';

/**
 * Parse untrusted input (body, params, query) with zod at the controller edge.
 * Failure is always `422 VALIDATION_ERROR` with `details.issues` = [{ path, code, message }].
 * Issues never echo the offending value, only where and why.
 */
export function parse<S extends z.ZodType>(schema: S, data: unknown): z.output<S> {
  const r = schema.safeParse(data);
  if (r.success) return r.data;
  throw new UnprocessableEntityException({
    issues: r.error.issues.map((i) => ({ path: i.path.join('.'), code: i.code, message: i.message })),
  });
}
