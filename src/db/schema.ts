import { integer, jsonb, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import type { GarmentPoints } from '@/types/garment';

export const garmentCategoryEnum = pgEnum('garment_category', ['top', 'bottom', 'dress', 'shoes']);
export const garmentStatusEnum = pgEnum('garment_status', ['processing', 'ready', 'failed']);
export const lookedRealEnum = pgEnum('looked_real', ['yes', 'somewhat', 'no']);

// RLS is on with no policies: only the server (Postgres owner) reads and writes.
export const garments = pgTable('garments', {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  category: garmentCategoryEnum().notNull(),
  layer: integer().notNull(),
  originalUrl: text(),
  imageUrl: text(),
  partsUrl: text(),
  width: integer(),
  height: integer(),
  points: jsonb().$type<GarmentPoints>(),
  status: garmentStatusEnum().notNull().default('processing'),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
}).enableRLS();

export const feedback = pgTable('feedback', {
  id: uuid().primaryKey().defaultRandom(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  garmentId: uuid().references(() => garments.id, { onDelete: 'set null' }),
  rating: integer().notNull(),
  lookedReal: lookedRealEnum().notNull(),
  comment: text(),
  deviceType: text().notNull(),
  avgFps: integer(),
}).enableRLS();
