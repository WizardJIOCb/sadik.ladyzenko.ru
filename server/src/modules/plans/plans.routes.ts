import type { FastifyInstance } from 'fastify';
import { eq, and } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { gardens } from '../../db/schema/gardens.js';
import { plans } from '../../db/schema/plans.js';
import { planObjects } from '../../db/schema/plan-objects.js';
import { beds } from '../../db/schema/beds.js';
import { requireAuth } from '../../plugins/auth.js';
import { createPlanSchema, updatePlanSchema } from '@sadik/shared';
import { NotFoundError, ForbiddenError } from '../../utils/errors.js';
import slugify from 'slugify';
import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

function loadJson<T>(relativePath: string): T {
  const fullPath = resolve(__dirname, '../../../../seed', relativePath);
  return JSON.parse(readFileSync(fullPath, 'utf-8')) as T;
}

interface TemplateObject {
  type: string;
  name: string;
  xM: number;
  yM: number;
  wM: number;
  hM: number;
  stylePreset: string;
}

interface PlanTemplate {
  id: string;
  title: string;
  description: string;
  canvas: { widthM: number; heightM: number; gridStepM: number; snapToGrid: boolean };
  objects: TemplateObject[];
}

interface StylePreset {
  id: string;
  style: { fill?: string; stroke?: string; strokeWidth?: number; labelColor?: string };
}

let templateCache: PlanTemplate[] | null = null;
let presetsCache: StylePreset[] | null = null;

function getTemplates(): PlanTemplate[] {
  if (!templateCache) templateCache = loadJson<PlanTemplate[]>('plan_templates.json');
  return templateCache;
}

function getPresets(): StylePreset[] {
  if (!presetsCache) presetsCache = loadJson<StylePreset[]>('style_presets.json');
  return presetsCache;
}

function makeSlug(title: string): string {
  return slugify(title, { lower: true, strict: true, locale: 'ru' });
}

async function verifyGardenOwnership(gardenId: string, userId: string) {
  const [garden] = await db
    .select()
    .from(gardens)
    .where(eq(gardens.id, gardenId))
    .limit(1);
  if (!garden) throw new NotFoundError('Сад не найден');
  if (garden.ownerId !== userId) throw new ForbiddenError('Нет доступа');
  return garden;
}

export default async function planRoutes(fastify: FastifyInstance) {
  fastify.addHook('preHandler', requireAuth);

  // GET /api/app/plan-templates
  fastify.get('/plan-templates', async () => {
    return { templates: getTemplates() };
  });

  // GET /api/app/style-presets
  fastify.get('/style-presets', async () => {
    return { presets: getPresets() };
  });

  // POST /api/app/gardens/:gardenId/plans
  fastify.post<{ Params: { gardenId: string } }>(
    '/gardens/:gardenId/plans',
    async (request, reply) => {
      const { gardenId } = request.params;
      await verifyGardenOwnership(gardenId, request.userId!);
      const body = createPlanSchema.parse(request.body);

      let widthM = body.widthM;
      let heightM = body.heightM;
      let gridStepM = body.gridStepM;
      let snapToGrid = body.snapToGrid;

      // If template specified, use its canvas settings
      const template = body.templateId
        ? getTemplates().find((t) => t.id === body.templateId)
        : null;

      if (template) {
        widthM = template.canvas.widthM;
        heightM = template.canvas.heightM;
        gridStepM = template.canvas.gridStepM;
        snapToGrid = template.canvas.snapToGrid;
      }

      const slug = makeSlug(body.title);

      const [plan] = await db
        .insert(plans)
        .values({
          gardenId,
          slug,
          title: body.title,
          description: body.description ?? null,
          widthM,
          heightM,
          gridStepM,
          snapToGrid,
          lat: body.lat ?? null,
          lon: body.lon ?? null,
          timezone: body.timezone ?? null,
          locationLabel: body.locationLabel ?? null,
          privacyLocation: body.privacyLocation,
        })
        .returning();

      // Populate objects from template
      if (template && template.objects.length > 0) {
        const presets = getPresets();
        const objectValues = template.objects.map((obj, idx) => {
          const preset = presets.find((p) => p.id === obj.stylePreset);
          return {
            planId: plan.id,
            type: obj.type,
            name: obj.name,
            xM: obj.xM,
            yM: obj.yM,
            wM: obj.wM,
            hM: obj.hM,
            styleJson: preset?.style ?? null,
            sortOrder: idx,
          };
        });

        const insertedObjects = await db.insert(planObjects).values(objectValues).returning();

        // Create bed records for bed-type objects
        const bedObjects = insertedObjects.filter((o) => o.type === 'bed');
        if (bedObjects.length > 0) {
          await db.insert(beds).values(
            bedObjects.map((o, idx) => ({
              objectId: o.id,
              bedNumber: idx + 1,
            })),
          );
        }
      }

      return reply.status(201).send({ plan });
    },
  );

  // GET /api/app/gardens/:gardenId/plans
  fastify.get<{ Params: { gardenId: string } }>(
    '/gardens/:gardenId/plans',
    async (request) => {
      const { gardenId } = request.params;
      await verifyGardenOwnership(gardenId, request.userId!);

      const result = await db
        .select()
        .from(plans)
        .where(eq(plans.gardenId, gardenId))
        .orderBy(plans.createdAt);

      return { plans: result };
    },
  );

  // GET /api/app/gardens/:gardenId/plans/:planId
  fastify.get<{ Params: { gardenId: string; planId: string } }>(
    '/gardens/:gardenId/plans/:planId',
    async (request) => {
      const { gardenId, planId } = request.params;
      await verifyGardenOwnership(gardenId, request.userId!);

      const [plan] = await db
        .select()
        .from(plans)
        .where(and(eq(plans.id, planId), eq(plans.gardenId, gardenId)))
        .limit(1);

      if (!plan) throw new NotFoundError('План не найден');
      return { plan };
    },
  );

  // PATCH /api/app/gardens/:gardenId/plans/:planId
  fastify.patch<{ Params: { gardenId: string; planId: string } }>(
    '/gardens/:gardenId/plans/:planId',
    async (request) => {
      const { gardenId, planId } = request.params;
      await verifyGardenOwnership(gardenId, request.userId!);

      const body = updatePlanSchema.parse(request.body);
      const updates: Record<string, unknown> = { ...body, updatedAt: new Date() };
      if (body.title) {
        updates.slug = makeSlug(body.title);
      }

      const [updated] = await db
        .update(plans)
        .set(updates)
        .where(and(eq(plans.id, planId), eq(plans.gardenId, gardenId)))
        .returning();

      if (!updated) throw new NotFoundError('План не найден');
      return { plan: updated };
    },
  );

  // DELETE /api/app/gardens/:gardenId/plans/:planId
  fastify.delete<{ Params: { gardenId: string; planId: string } }>(
    '/gardens/:gardenId/plans/:planId',
    async (request, reply) => {
      const { gardenId, planId } = request.params;
      await verifyGardenOwnership(gardenId, request.userId!);
      await db.delete(plans).where(and(eq(plans.id, planId), eq(plans.gardenId, gardenId)));
      return reply.status(204).send();
    },
  );
}
