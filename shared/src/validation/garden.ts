import { z } from 'zod';
import { OBJECT_TYPES } from '../constants/defaults.js';

export const createGardenSchema = z.object({
  title: z.string().min(1, 'Название обязательно').max(256),
  description: z.string().max(2000).nullable().optional(),
  visibility: z.enum(['private', 'unlisted', 'public']).default('private'),
});

export const updateGardenSchema = z.object({
  title: z.string().min(1).max(256).optional(),
  description: z.string().max(2000).nullable().optional(),
  visibility: z.enum(['private', 'unlisted', 'public']).optional(),
  coverImageUrl: z.string().url().nullable().optional(),
});

export const createPlanSchema = z.object({
  title: z.string().min(1, 'Название обязательно').max(256),
  description: z.string().max(2000).nullable().optional(),
  widthM: z.number().min(1).max(200),
  heightM: z.number().min(1).max(200),
  gridStepM: z.number().default(0.5),
  snapToGrid: z.boolean().default(true),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lon: z.number().min(-180).max(180).nullable().optional(),
  timezone: z.string().max(64).nullable().optional(),
  locationLabel: z.string().max(256).nullable().optional(),
  privacyLocation: z.enum(['exact', 'approx', 'hidden']).default('hidden'),
  templateId: z.string().max(100).optional(),
});

export const updatePlanSchema = z.object({
  title: z.string().min(1).max(256).optional(),
  description: z.string().max(2000).nullable().optional(),
  widthM: z.number().min(1).max(200).optional(),
  heightM: z.number().min(1).max(200).optional(),
  gridStepM: z.number().optional(),
  snapToGrid: z.boolean().optional(),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lon: z.number().min(-180).max(180).nullable().optional(),
  timezone: z.string().max(64).nullable().optional(),
  locationLabel: z.string().max(256).nullable().optional(),
  privacyLocation: z.enum(['exact', 'approx', 'hidden']).optional(),
});

const objectStyleSchema = z.object({
  fill: z.string().optional(),
  stroke: z.string().optional(),
  strokeWidth: z.number().optional(),
  labelColor: z.string().optional(),
});

const bedDataSchema = z.object({
  bedNumber: z.number().int().nullable().optional(),
  zone: z.string().max(64).nullable().optional(),
  hasTrellis: z.boolean().optional(),
  rowsCount: z.number().int().min(1).max(10).optional(),
  notes: z.string().max(2000).nullable().optional(),
});

export const createPlanObjectSchema = z.object({
  type: z.enum(OBJECT_TYPES),
  name: z.string().min(1).max(256),
  xM: z.number().min(0),
  yM: z.number().min(0),
  wM: z.number().min(0.1),
  hM: z.number().min(0.1),
  rotationDeg: z.number().default(0),
  styleJson: objectStyleSchema.nullable().optional(),
  metaJson: z.record(z.unknown()).nullable().optional(),
  bed: bedDataSchema.optional(),
});

export const updatePlanObjectSchema = z.object({
  name: z.string().min(1).max(256).optional(),
  xM: z.number().min(0).optional(),
  yM: z.number().min(0).optional(),
  wM: z.number().min(0.1).optional(),
  hM: z.number().min(0.1).optional(),
  rotationDeg: z.number().optional(),
  styleJson: objectStyleSchema.nullable().optional(),
  metaJson: z.record(z.unknown()).nullable().optional(),
  bed: bedDataSchema.optional(),
});

export const bulkUpdateObjectsSchema = z.object({
  updates: z.array(
    z.object({
      id: z.string().uuid(),
      xM: z.number().min(0).optional(),
      yM: z.number().min(0).optional(),
      wM: z.number().min(0.1).optional(),
      hM: z.number().min(0.1).optional(),
      rotationDeg: z.number().optional(),
    }),
  ),
});

export type CreateGardenInput = z.infer<typeof createGardenSchema>;
export type UpdateGardenInput = z.infer<typeof updateGardenSchema>;
export type CreatePlanInput = z.infer<typeof createPlanSchema>;
export type UpdatePlanInput = z.infer<typeof updatePlanSchema>;
export type CreatePlanObjectInput = z.infer<typeof createPlanObjectSchema>;
export type UpdatePlanObjectInput = z.infer<typeof updatePlanObjectSchema>;
export type BulkUpdateObjectsInput = z.infer<typeof bulkUpdateObjectsSchema>;
