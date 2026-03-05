import {
  pgTable,
  uuid,
  varchar,
  text,
  real,
  integer,
  timestamp,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';
import { users } from './users';

export const gardens = pgTable(
  'gardens',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ownerId: uuid('owner_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    slug: varchar('slug', { length: 128 }).notNull(),
    title: varchar('title', { length: 256 }).notNull(),
    description: text('description'),
    visibility: varchar('visibility', { length: 16 }).notNull().default('private'),
    coverImageUrl: text('cover_image_url'),
    ratingAvg: real('rating_avg').notNull().default(0),
    ratingCount: integer('rating_count').notNull().default(0),
    commentCount: integer('comment_count').notNull().default(0),
    totalViews: integer('total_views').notNull().default(0),
    views7d: integer('views_7d').notNull().default(0),
    views30d: integer('views_30d').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('gardens_slug_idx').on(table.slug),
    index('gardens_owner_idx').on(table.ownerId),
  ],
);
