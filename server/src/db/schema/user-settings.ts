import { pgTable, uuid, varchar, boolean, time, timestamp } from 'drizzle-orm/pg-core';
import { users } from './users';
import { themes } from './themes';

export const userSettings = pgTable('user_settings', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  themeId: varchar('theme_id', { length: 50 })
    .notNull()
    .default('anyutin_light')
    .references(() => themes.id),
  emailEnabled: boolean('email_enabled').notNull().default(true),
  pushEnabled: boolean('push_enabled').notNull().default(false),
  digestDailyEnabled: boolean('digest_daily_enabled').notNull().default(true),
  digestWeeklyEnabled: boolean('digest_weekly_enabled').notNull().default(true),
  weatherAlertsEnabled: boolean('weather_alerts_enabled').notNull().default(true),
  quietHoursStart: time('quiet_hours_start').notNull().default('22:00'),
  quietHoursEnd: time('quiet_hours_end').notNull().default('08:00'),
  timezone: varchar('timezone', { length: 64 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
