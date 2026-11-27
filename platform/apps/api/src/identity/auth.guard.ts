import { type CanActivate, type ExecutionContext, Inject, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthenticationFailure, IdentityService } from './identity.service.js';
import { IS_PUBLIC } from './public.decorator.js';
import type { RequestWithContext } from './request-context.js';

/** Registered globally (APP_GUARD): every route requires a verified bearer token unless marked @Public(). */
@Injectable()
export class AuthGuard implements CanActivate {
  private readonly log = new Logger('Auth');

  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(IdentityService) private readonly identity: IdentityService,
  ) {}

  async canActivate(host: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC, [host.getHandler(), host.getClass()]);
    if (isPublic) return true;

    const req = host.switchToHttp().getRequest<RequestWithContext>();
    try {
      req.requestContext = await this.identity.authenticate(req.headers.authorization);
      return true;
    } catch (err) {
      // Reason code only: no token, subject, issuer or personal data in logs.
      this.log.warn(`authentication failed: ${err instanceof AuthenticationFailure ? err.reason : 'internal_error'}`);
      throw new UnauthorizedException();
    }
  }
}
