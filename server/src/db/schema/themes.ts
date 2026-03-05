import { pgTable, varchar, jsonb, integer } from 'drizzle-orm/pg-core';

export const themes = pgTable('themes', {
  id: varchar('id', { length: 50 }).primaryKey(),
  title: varchar('title', { length: 100 }).notNull(),
  tokens: jsonb('tokens').notNull().$type<Record<string, string>>(),
  sortOrder: integer('sort_order').notNull().default(0),
});
