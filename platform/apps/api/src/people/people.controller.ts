import { Controller, Get, Inject, NotFoundException, Param, Query } from '@nestjs/common';
import { z } from 'zod';
import { TenantDb } from '../db/database.module.js';
import { parse } from '../http/validation.js';
import { Ctx, type RequestContext } from '../identity/request-context.js';

/**
 * Read-only directory endpoints (T5). There is NO authorisation logic here:
 * PostgreSQL row-level security decides what each caller may see (reach,
 * guardian/teacher/warden relationships, tenant). This layer validates input,
 * runs inside TenantDb.run() and shapes the output.
 *
 * "Not allowed" and "does not exist" are the same answer (404) so ids cannot be probed.
 * `date_of_birth` is deliberately NOT selected: restricted fields wait for
 * classification (T7) and are omitted for everyone until then (fail closed).
 */
export interface OrgUnitDto { id: string; parentId: string | null; kind: string; name: string; path: string }
export interface PersonDto { id: string; orgPath: string; givenName: string; familyName: string; createdAt: string }
export interface RelationshipDto {
  id: string; subjectPersonId: string; relation: string; objectPersonId: string;
  validFrom: string; validTo: string | null; provenance: string;
}

const Uuid = z.uuid();
const ListQuery = z.strictObject({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  cursor: Uuid.optional(),
});

interface PersonRow { id: string; org_path: string; given_name: string; family_name: string; created_at: Date }
export const toPerson = (r: PersonRow): PersonDto => ({
  id: r.id, orgPath: r.org_path, givenName: r.given_name, familyName: r.family_name, createdAt: r.created_at.toISOString(),
});
interface RelationshipRow {
  id: string; subject_person_id: string; relation: string; object_person_id: string;
  valid_from: Date; valid_to: Date | null; provenance: string;
}
export const REL_COLUMNS = 'id, subject_person_id, relation, object_person_id, valid_from, valid_to, provenance';
export const toRelationship = (r: RelationshipRow): RelationshipDto => ({
  id: r.id, subjectPersonId: r.subject_person_id, relation: r.relation, objectPersonId: r.object_person_id,
  validFrom: r.valid_from.toISOString(), validTo: r.valid_to ? r.valid_to.toISOString() : null, provenance: r.provenance,
});

@Controller('v1')
export class PeopleController {
  constructor(@Inject(TenantDb) private readonly db: TenantDb) {}

  /** The org tree the caller can reach, plus ancestors so breadcrumbs work. */
  @Get('org-units')
  orgUnits(@Ctx() ctx: RequestContext): Promise<{ items: OrgUnitDto[] }> {
    return this.db.run(ctx, async (tx) => {
      const { rows } = await tx.query<{ id: string; parent_id: string | null; kind: string; name: string; path: string }>(
        'select id, parent_id, kind, name, path::text as path from org_unit order by path limit 1000');
      return { items: rows.map((r) => ({ id: r.id, parentId: r.parent_id, kind: r.kind, name: r.name, path: r.path })) };
    });
  }

  /** People the caller may see, keyset-paginated by id. */
  @Get('persons')
  persons(@Ctx() ctx: RequestContext, @Query() query: unknown): Promise<{ items: PersonDto[]; nextCursor: string | null }> {
    const q = parse(ListQuery, query);
    return this.db.run(ctx, async (tx) => {
      const { rows } = await tx.query<PersonRow>(
        `select id, org_path::text as org_path, given_name, family_name, created_at
           from person where ($1::uuid is null or id > $1::uuid) order by id limit $2`,
        [q.cursor ?? null, q.limit + 1]);
      const page = rows.slice(0, q.limit);
      return { items: page.map(toPerson), nextCursor: rows.length > q.limit ? (page.at(-1)?.id ?? null) : null };
    });
  }

  @Get('persons/:id')
  person(@Ctx() ctx: RequestContext, @Param('id') idParam: string): Promise<PersonDto> {
    const id = parse(Uuid, idParam);
    return this.db.run(ctx, async (tx) => {
      const { rows } = await tx.query<PersonRow>(
        'select id, org_path::text as org_path, given_name, family_name, created_at from person where id = $1', [id]);
      const row = rows[0];
      if (!row) throw new NotFoundException();
      return toPerson(row);
    });
  }

  /** Relationships whose object is this person, as far as RLS lets the caller see them. */
  @Get('persons/:id/relationships')
  relationships(@Ctx() ctx: RequestContext, @Param('id') idParam: string): Promise<{ items: RelationshipDto[] }> {
    const id = parse(Uuid, idParam);
    return this.db.run(ctx, async (tx) => {
      const visible = await tx.query('select 1 from person where id = $1', [id]);
      if (visible.rowCount === 0) throw new NotFoundException();
      const { rows } = await tx.query<RelationshipRow>(
        `select ${REL_COLUMNS} from relationship where object_person_id = $1 order by valid_from, id limit 500`, [id]);
      return { items: rows.map(toRelationship) };
    });
  }
}
