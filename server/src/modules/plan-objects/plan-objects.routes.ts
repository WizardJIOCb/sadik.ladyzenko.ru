import type { FastifyInstance } from 'fastify';
import { eq, and, inArray } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { plans } from '../../db/schema/plans.js';
import { gardens } from '../../db/schema/gardens.js';
import { planObjects } from '../../db/schema/plan-objects.js';
import { beds } from '../../db/schema/beds.js';
import { requireAuth } from '../../plugins/auth.js';
import {
  createPlanObjectSchema,
  updatePlanObjectSchema,
  bulkUpdateObjectsSchema,
} from '@sadik/shared';
import { NotFoundError, ForbiddenError } from '../../utils/errors.js';

async function verifyPlanOwnership(planId: string, userId: string) {
  const [plan] = await db.select().from(plans).where(eq(plans.id, planId)).limit(1);
  if (!plan) throw new NotFoundError('План не найден');

  const [garden] = await db
    .select()
    .from(gardens)
    .where(eq(gardens.id, plan.gardenId))
    .limit(1);
  if (!garden || garden.ownerId !== userId) throw new ForbiddenError('Нет доступа');

  return plan;
}

async function getObjectsWithBeds(planId: string) {
  const objects = await db
    .select()
    .from(planObjects)
    .where(eq(planObjects.planId, planId))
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

  return objects.map((obj) => ({
    ...obj,
    bed: obj.type === 'bed' ? bedMap.get(obj.id) ?? null : null,
  }));
}

export default async function planObjectRoutes(fastify: FastifyInstance) {
  fastify.addHook('preHandler', requireAuth);

  // POST /api/app/plans/:planId/objects
  fastify.post<{ Params: { planId: string } }>('/:planId/objects', async (request, reply) => {
    const { planId } = request.params;
    await verifyPlanOwnership(planId, request.userId!);

    const body = createPlanObjectSchema.parse(request.body);

    const [obj] = await db
      .insert(planObjects)
      .values({
        planId,
        type: body.type,
        name: body.name,
        xM: body.xM,
        yM: body.yM,
        wM: body.wM,
        hM: body.hM,
        rotationDeg: body.rotationDeg,
        styleJson: body.styleJson ?? null,
        metaJson: body.metaJson ?? null,
      })
      .returning();

    let bed = null;
    if (body.type === 'bed') {
      [bed] = await db
        .insert(beds)
        .values({
          objectId: obj.id,
          bedNumber: body.bed?.bedNumber ?? null,
          zone: body.bed?.zone ?? null,
          hasTrellis: body.bed?.hasTrellis ?? false,
          rowsCount: body.bed?.rowsCount ?? 1,
          notes: body.bed?.notes ?? null,
        })
        .returning();
    }

    return reply.status(201).send({ object: { ...obj, bed } });
  });

  // GET /api/app/plans/:planId/objects
  fastify.get<{ Params: { planId: string } }>('/:planId/objects', async (request) => {
    const { planId } = request.params;
    await verifyPlanOwnership(planId, request.userId!);
    const objects = await getObjectsWithBeds(planId);
    return { objects };
  });

  // GET /api/app/plans/:planId/objects/:objectId
  fastify.get<{ Params: { planId: string; objectId: string } }>(
    '/:planId/objects/:objectId',
    async (request) => {
      const { planId, objectId } = request.params;
      await verifyPlanOwnership(planId, request.userId!);

      const [obj] = await db
        .select()
        .from(planObjects)
        .where(and(eq(planObjects.id, objectId), eq(planObjects.planId, planId)))
        .limit(1);

      if (!obj) throw new NotFoundError('Объект не найден');

      let bed = null;
      if (obj.type === 'bed') {
        [bed] = await db.select().from(beds).where(eq(beds.objectId, obj.id)).limit(1);
      }

      return { object: { ...obj, bed } };
    },
  );

  // PATCH /api/app/plans/:planId/objects/:objectId
  fastify.patch<{ Params: { planId: string; objectId: string } }>(
    '/:planId/objects/:objectId',
    async (request) => {
      const { planId, objectId } = request.params;
      await verifyPlanOwnership(planId, request.userId!);

      const body = updatePlanObjectSchema.parse(request.body);
      const { bed: bedData, ...objData } = body;

      const [updated] = await db
        .update(planObjects)
        .set({ ...objData, updatedAt: new Date() })
        .where(and(eq(planObjects.id, objectId), eq(planObjects.planId, planId)))
        .returning();

      if (!updated) throw new NotFoundError('Объект не найден');

      let bed = null;
      if (bedData && updated.type === 'bed') {
        const [existingBed] = await db
          .select()
          .from(beds)
          .where(eq(beds.objectId, objectId))
          .limit(1);

        if (existingBed) {
          [bed] = await db
            .update(beds)
            .set(bedData)
            .where(eq(beds.objectId, objectId))
            .returning();
        } else {
          [bed] = await db
            .insert(beds)
            .values({ objectId, ...bedData })
            .returning();
        }
      } else if (updated.type === 'bed') {
        [bed] = await db.select().from(beds).where(eq(beds.objectId, objectId)).limit(1);
      }

      return { object: { ...updated, bed } };
    },
  );

  // DELETE /api/app/plans/:planId/objects/:objectId
  fastify.delete<{ Params: { planId: string; objectId: string } }>(
    '/:planId/objects/:objectId',
    async (request, reply) => {
      const { planId, objectId } = request.params;
      await verifyPlanOwnership(planId, request.userId!);
      await db
        .delete(planObjects)
        .where(and(eq(planObjects.id, objectId), eq(planObjects.planId, planId)));
      return reply.status(204).send();
    },
  );

  // PATCH /api/app/plans/:planId/objects/bulk
  fastify.patch<{ Params: { planId: string } }>(
    '/:planId/objects/bulk',
    async (request) => {
      const { planId } = request.params;
      await verifyPlanOwnership(planId, request.userId!);

      const body = bulkUpdateObjectsSchema.parse(request.body);

      const results = [];
      for (const update of body.updates) {
        const { id, ...fields } = update;
        const [updated] = await db
          .update(planObjects)
          .set({ ...fields, updatedAt: new Date() })
          .where(and(eq(planObjects.id, id), eq(planObjects.planId, planId)))
          .returning();
        if (updated) results.push(updated);
      }

      return { objects: results };
    },
  );
}
