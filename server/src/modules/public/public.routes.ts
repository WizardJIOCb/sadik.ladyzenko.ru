import type { FastifyInstance } from 'fastify';
import { eq, and, ne } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { gardens } from '../../db/schema/gardens.js';
import { plans } from '../../db/schema/plans.js';
import { planObjects } from '../../db/schema/plan-objects.js';
import { beds } from '../../db/schema/beds.js';
import { inArray } from 'drizzle-orm';
import { NotFoundError } from '../../utils/errors.js';

export default async function publicRoutes(fastify: FastifyInstance) {
  // GET /api/gardens/:slug
  fastify.get<{ Params: { slug: string } }>('/gardens/:slug', async (request) => {
    const { slug } = request.params;
    const [garden] = await db
      .select()
      .from(gardens)
      .where(and(eq(gardens.slug, slug), ne(gardens.visibility, 'private')))
      .limit(1);

    if (!garden) throw new NotFoundError('Сад не найден');

    const gardenPlans = await db
      .select()
      .from(plans)
      .where(eq(plans.gardenId, garden.id))
      .orderBy(plans.createdAt);

    return { garden, plans: gardenPlans };
  });

  // GET /api/gardens/:slug/plans/:planSlug
  fastify.get<{ Params: { slug: string; planSlug: string } }>(
    '/gardens/:slug/plans/:planSlug',
    async (request) => {
      const { slug, planSlug } = request.params;
      const [garden] = await db
        .select()
        .from(gardens)
        .where(and(eq(gardens.slug, slug), ne(gardens.visibility, 'private')))
        .limit(1);

      if (!garden) throw new NotFoundError('Сад не найден');

      const [plan] = await db
        .select()
        .from(plans)
        .where(and(eq(plans.gardenId, garden.id), eq(plans.slug, planSlug)))
        .limit(1);

      if (!plan) throw new NotFoundError('План не найден');

      // Load objects with beds
      const objects = await db
        .select()
        .from(planObjects)
        .where(eq(planObjects.planId, plan.id))
        .orderBy(planObjects.sortOrder);

      const bedObjectIds = objects.filter((o) => o.type === 'bed').map((o) => o.id);
      let bedMap = new Map<string, typeof beds.$inferSelect>();

      if (bedObjectIds.length > 0) {
        const bedRows = await db
          .select()
          .from(beds)
          .where(inArray(beds.objectId, bedObjectIds));
        bedMap = new Map(bedRows.map((b) => [b.objectId, b]));
      }

      const objectsWithBeds = objects.map((obj) => ({
        ...obj,
        bed: obj.type === 'bed' ? bedMap.get(obj.id) ?? null : null,
      }));

      return { garden, plan, objects: objectsWithBeds };
    },
  );
}
