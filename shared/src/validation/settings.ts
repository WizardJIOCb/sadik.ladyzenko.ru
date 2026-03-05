import { z } from 'zod';

export const updateSettingsSchema = z.object({
  themeId: z.string().max(50).optional(),
  emailEnabled: z.boolean().optional(),
  pushEnabled: z.boolean().optional(),
  digestDailyEnabled: z.boolean().optional(),
  digestWeeklyEnabled: z.boolean().optional(),
  weatherAlertsEnabled: z.boolean().optional(),
  quietHoursStart: z
    .string()
    .regex(/^\d{2}:\d{2}$/, 'Формат HH:MM')
    .optional(),
  quietHoursEnd: z
    .string()
    .regex(/^\d{2}:\d{2}$/, 'Формат HH:MM')
    .optional(),
  timezone: z.string().max(64).nullable().optional(),
});

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
