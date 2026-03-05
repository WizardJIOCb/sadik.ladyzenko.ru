import {
  pgTable,
  uuid,
  varchar,
  text,
  real,
  boolean,
  timestamp,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';
import { gardens } from './gardens';

export const plans = pgTable(
  'plans',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    gardenId: uuid('garden_id')
      .notNull()
      .references(() => gardens.id, { onDelete: 'cascade' }),
    slug: varchar('slug', { length: 128 }).notNull(),
    title: varchar('title', { length: 256 }).notNull(),
    description: text('description'),
    widthM: real('width_m').notNull(),
    heightM: real('height_m').notNull(),
    gridStepM: real('grid_step_m').notNull().default(0.5),
    snapToGrid: boolean('snap_to_grid').notNull().default(true),
    lat: real('lat'),
    lon: real('lon'),
    timezone: varchar('timezone', { length: 64 }),
    locationLabel: varchar('location_label', { length: 256 }),
    privacyLocation: varchar('privacy_location', { length: 16 }).notNull().default('hidden'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('plans_garden_slug_idx').on(table.gardenId, table.slug),
    index('plans_garden_idx').on(table.gardenId),
  ],
);
