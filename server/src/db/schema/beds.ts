import { pgTable, uuid, varchar, boolean, integer, text, uniqueIndex } from 'drizzle-orm/pg-core';
import { planObjects } from './plan-objects';

export const beds = pgTable(
  'beds',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    objectId: uuid('object_id')
      .notNull()
      .references(() => planObjects.id, { onDelete: 'cascade' }),
    bedNumber: integer('bed_number'),
    zone: varchar('zone', { length: 64 }),
    hasTrellis: boolean('has_trellis').notNull().default(false),
    rowsCount: integer('rows_count').notNull().default(1),
    notes: text('notes'),
  },
  (table) => [uniqueIndex('beds_object_idx').on(table.objectId)],
);
