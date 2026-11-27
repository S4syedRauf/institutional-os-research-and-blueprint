import { Controller, Get, Inject, ServiceUnavailableException } from '@nestjs/common';
import { PreAuthDb } from '../db/database.module.js';
import { Public } from '../identity/public.decorator.js';

@Public()
@Controller('health')
export class HealthController {
  constructor(@Inject(PreAuthDb) private readonly db: PreAuthDb) {}

  /** Liveness: the process is up. Touches nothing. */
  @Get()
  live(): { status: 'ok' } {
    return { status: 'ok' };
  }

  /** Readiness: the database answers. */
  @Get('ready')
  async ready(): Promise<{ status: 'ok' }> {
    try {
      await this.db.ping();
    } catch {
      throw new ServiceUnavailableException();
    }
    return { status: 'ok' };
  }
}
