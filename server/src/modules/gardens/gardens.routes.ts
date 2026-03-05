import type { FastifyInstance } from 'fastify';
import { eq, and } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { gardens } from '../../db/schema/gardens.js';
import { plans } from '../../db/schema/plans.js';
import { requireAuth } from '../../plugins/auth.js';
import { createGardenSchema, updateGardenSchema } from '@sadik/shared';
import { NotFoundError, ForbiddenError } from '../../utils/errors.js';
import slugify from 'slugify';

function makeSlug(title: string): string {
  return slugify(title, { lower: true, strict: true, locale: 'ru' });
}

async function uniqueSlug(base: string): Promise<string> {
  let slug = makeSlug(base);
  let suffix = 0;
  while (true) {
    const candidate = suffix === 0 ? slug : `${slug}-${suffix}`;
    const [existing] = await db
      .select({ id: gardens.id })
      .from(gardens)
      .where(eq(gardens.slug, candidate))
      .limit(1);
    if (!existing) return candidate;
    suffix++;
  }
}

async function verifyOwnership(gardenId: string, userId: string) {
  const [garden] = await db
    .select()
    .from(gardens)
    .where(eq(gardens.id, gardenId))
    .limit(1);
  if (!garden) throw new NotFoundError('Сад не найден');
  if (garden.ownerId !== userId) throw new ForbiddenError('Нет доступа');
  return garden;
}

export default async function gardenRoutes(fastify: FastifyInstance) {
  fastify.addHook('preHandler', requireAuth);

  // POST /api/app/gardens
  fastify.post('/', async (request, reply) => {
    const userId = request.userId!;
    const body = createGardenSchema.parse(request.body);
    const slug = await uniqueSlug(body.title);

    const [garden] = await db
      .insert(gardens)
      .values({
        ownerId: userId,
        slug,
        title: body.title,
        description: body.description ?? null,
        visibility: body.visibility,
      })
      .returning();

    return reply.status(201).send({ garden });
  });

  // GET /api/app/gardens
  fastify.get('/', async (request) => {
    const userId = request.userId!;
    const result = await db
      .select()
      .from(gardens)
      .where(eq(gardens.ownerId, userId))
      .orderBy(gardens.createdAt);
    return { gardens: result };
  });

  // GET /api/app/gardens/:gardenId
  fastify.get<{ Params: { gardenId: string } }>('/:gardenId', async (request) => {
    const garden = await verifyOwnership(request.params.gardenId, request.userId!);
    return { garden };
  });

  // PATCH /api/app/gardens/:gardenId
  fastify.patch<{ Params: { gardenId: string } }>('/:gardenId', async (request) => {
    await verifyOwnership(request.params.gardenId, request.userId!);
    const body = updateGardenSchema.parse(request.body);

    const updates: Record<string, unknown> = { ...body, updatedAt: new Date() };
    if (body.title) {
      updates.slug = await uniqueSlug(body.title);
    }

    const [updated] = await db
      .update(gardens)
      .set(updates)
      .where(eq(gardens.id, request.params.gardenId))
      .returning();

    return { garden: updated };
  });

  // DELETE /api/app/gardens/:gardenId
  fastify.delete<{ Params: { gardenId: string } }>('/:gardenId', async (request, reply) => {
    await verifyOwnership(request.params.gardenId, request.userId!);
    await db.delete(gardens).where(eq(gardens.id, request.params.gardenId));
    return reply.status(204).send();
  });
}
