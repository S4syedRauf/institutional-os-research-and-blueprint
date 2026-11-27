import { Controller, Get, Inject, Logger, Optional, ServiceUnavailableException } from '@nestjs/common';
import { PreAuthDb } from '../db/database.module.js';
import { Public } from '../identity/public.decorator.js';

export interface ExpectedMigration { name: string; checksum: string }
export const EXPECTED_MIGRATIONS = Symbol('EXPECTED_MIGRATIONS');

@Public()
@Controller('health')
export class HealthController {
  private readonly log = new Logger('Health');

  constructor(
    @Inject(PreAuthDb) private readonly db: PreAuthDb,
    @Optional() @Inject(EXPECTED_MIGRATIONS) private readonly expected: readonly ExpectedMigration[] | null = null,
  ) {}

  /** Liveness: the process is up. Touches nothing. */
  @Get()
  live(): { status: 'ok' } {
    return { status: 'ok' };
  }

  /**
   * Readiness: the database answers AND it has every migration this build was released with, with the
   * checksums this build ships. A newer database (extra migrations) is fine: deploys run migrations first.
   * The 503 body is generic; the reason is logged (never the connection string).
   */
  @Get('ready')
  async ready(): Promise<{ status: 'ok'; schema?: string }> {
    try {
      await this.db.ping();
    } catch {
      this.log.warn('not ready: database_unreachable');
      throw new ServiceUnavailableException();
    }
    if (!this.expected) return { status: 'ok' };

    let applied: Array<{ name: string; checksum: string | null }>;
    try {
      applied = await this.db.appliedMigrations();
    } catch {
      this.log.warn('not ready: migrations_unreadable (has `migrate` run?)');
      throw new ServiceUnavailableException();
    }
    const have = new Map(applied.map((m) => [m.name, m.checksum]));
    const pending = this.expected.filter((m) => !have.has(m.name)).map((m) => m.name);
    if (pending.length) {
      this.log.warn(`not ready: migrations_pending ${pending.join(', ')}`);
      throw new ServiceUnavailableException();
    }
    const mismatched = this.expected.filter((m) => have.get(m.name) !== m.checksum).map((m) => m.name);
    if (mismatched.length) {
      this.log.warn(`not ready: migrations_mismatch ${mismatched.join(', ')}`);
      throw new ServiceUnavailableException();
    }
    return { status: 'ok', schema: this.expected.at(-1)?.name ?? '' };
  }
}
