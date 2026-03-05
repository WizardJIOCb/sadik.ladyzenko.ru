import {
  pgTable,
  uuid,
  varchar,
  real,
  integer,
  jsonb,
  timestamp,
  index,
} from 'drizzle-orm/pg-core';
import { plans } from './plans';

export const planObjects = pgTable(
  'plan_objects',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    planId: uuid('plan_id')
      .notNull()
      .references(() => plans.id, { onDelete: 'cascade' }),
    type: varchar('type', { length: 32 }).notNull(),
    name: varchar('name', { length: 256 }).notNull(),
    xM: real('x_m').notNull(),
    yM: real('y_m').notNull(),
    wM: real('w_m').notNull(),
    hM: real('h_m').notNull(),
    rotationDeg: real('rotation_deg').notNull().default(0),
    styleJson: jsonb('style_json').$type<{
      fill?: string;
      stroke?: string;
      strokeWidth?: number;
      labelColor?: string;
    }>(),
    metaJson: jsonb('meta_json').$type<Record<string, unknown>>(),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('plan_objects_plan_idx').on(table.planId)],
);
