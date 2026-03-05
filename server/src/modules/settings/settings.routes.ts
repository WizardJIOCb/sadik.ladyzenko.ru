import type { FastifyInstance } from 'fastify';
import { eq } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { userSettings } from '../../db/schema/user-settings.js';
import { themes } from '../../db/schema/themes.js';
import { requireAuth } from '../../plugins/auth.js';
import { updateSettingsSchema } from '@sadik/shared';

export default async function settingsRoutes(fastify: FastifyInstance) {
  fastify.addHook('preHandler', requireAuth);

  // GET /api/app/settings
  fastify.get('/', async (request) => {
    const userId = request.userId!;
    const [settings] = await db
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1);

    if (!settings) {
      // Create default settings
      const [created] = await db.insert(userSettings).values({ userId }).returning();
      return { settings: formatSettings(created) };
    }

    return { settings: formatSettings(settings) };
  });

  // PATCH /api/app/settings
  fastify.patch('/', async (request) => {
    const userId = request.userId!;
    const body = updateSettingsSchema.parse(request.body);

    const [updated] = await db
      .update(userSettings)
      .set({ ...body, updatedAt: new Date() })
      .where(eq(userSettings.userId, userId))
      .returning();

    return { settings: formatSettings(updated) };
  });

  // GET /api/app/themes
  fastify.get('/themes', async () => {
    const allThemes = await db.select().from(themes).orderBy(themes.sortOrder);
    return { themes: allThemes };
  });
}

function formatSettings(s: typeof userSettings.$inferSelect) {
  return {
    themeId: s.themeId,
    emailEnabled: s.emailEnabled,
    pushEnabled: s.pushEnabled,
    digestDailyEnabled: s.digestDailyEnabled,
    digestWeeklyEnabled: s.digestWeeklyEnabled,
    weatherAlertsEnabled: s.weatherAlertsEnabled,
    quietHoursStart: s.quietHoursStart,
    quietHoursEnd: s.quietHoursEnd,
    timezone: s.timezone,
  };
}
