import { type DynamicModule, Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import type pg from 'pg';
import { AccountsController } from './accounts/accounts.controller.js';
import { AuditController } from './audit/audit.controller.js';
import { AuthzController } from './authz/authz.controller.js';
import { DatabaseModule } from './db/database.module.js';
import { EXPECTED_MIGRATIONS, HealthController, type ExpectedMigration } from './health/health.controller.js';
import { ErrorFilter } from './http/error.filter.js';
import { AuthGuard } from './identity/auth.guard.js';
import { IdentityService } from './identity/identity.service.js';
import { JwksProvider } from './identity/jwks.js';
import { MeController } from './me/me.controller.js';
import { PeopleController } from './people/people.controller.js';

export interface AppModuleOptions { pool: pg.Pool; jwks: JwksProvider; expectedMigrations?: readonly ExpectedMigration[] }

@Module({})
export class AppModule {
  static register(opts: AppModuleOptions): DynamicModule {
    return {
      module: AppModule,
      imports: [DatabaseModule.forPool(opts.pool)],
      controllers: [HealthController, MeController, PeopleController, AuthzController, AccountsController, AuditController],
      providers: [
        { provide: JwksProvider, useValue: opts.jwks },
        { provide: EXPECTED_MIGRATIONS, useValue: opts.expectedMigrations ?? null },
        IdentityService,
        { provide: APP_GUARD, useClass: AuthGuard },
        { provide: APP_FILTER, useClass: ErrorFilter },
      ],
    };
  }
}
