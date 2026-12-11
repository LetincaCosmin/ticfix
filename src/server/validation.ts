import { z } from 'zod';

const id = z.string().trim().min(1).max(100);
export const businessInput = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().max(120).refine(v=>!v||/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v)).default(''),
  description: z.string().trim().max(3000).default(''),
  categoryId: id,
  categoryIds:z.array(id).max(12).default([]),
}).strict();

export const locationInput = z.object({
  businessId: id,
  localityId: id,
  name: z.string().trim().min(2).max(100),
  address: z.string().trim().min(3).max(250),
  capacity: z.number().int().min(1).max(50),
  timeZone: z.literal('Europe/Bucharest').default('Europe/Bucharest'),
}).strict();

export const serviceInput = z.object({
  locationId: id,
  categoryId: id,
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(2000).default(''),
  durationMinutes: z.number().int().min(5).max(720),
  bufferBeforeMinutes: z.number().int().min(0).max(180).default(0),
  bufferAfterMinutes: z.number().int().min(0).max(180).default(0),
  priceBani: z.number().int().min(0).max(100_000_000),
}).strict();

export const moderationInput = z.discriminatedUnion('decision', [
  z.object({ businessId: id, decision: z.literal('APPROVED') }).strict(),
  z.object({ businessId: id, decision: z.literal('REJECTED'), reason: z.string().trim().min(3).max(1000) }).strict(),
]);

export const scheduleInput = z.object({
  locationId: id,
  dayOfWeek: z.number().int().min(0).max(6),
  opensMinute: z.number().int().min(0).max(1439),
  closesMinute: z.number().int().min(1).max(1440),
  closed: z.boolean().default(false),
}).strict().refine(value => value.closed || value.opensMinute < value.closesMinute, { message: 'Opening time must precede closing time.' });
