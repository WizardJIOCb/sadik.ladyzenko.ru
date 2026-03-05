import { pgTable, varchar, jsonb } from 'drizzle-orm/pg-core';

export const cropKinds = pgTable('crop_kinds', {
  id: varchar('id', { length: 50 }).primaryKey(),
  title: varchar('title', { length: 100 }).notNull(),
  defaultParams: jsonb('default_params').notNull().$type<Record<string, unknown>>(),
});
