import { z } from 'zod';
export const discoveryQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  location: z.string().trim().max(100).optional(),
  type: z.string().max(100).optional(),
  category: z.string().max(100).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  sort: z.enum(['recent', 'name']).default('recent'),
  featured: z.enum(['true', 'false']).optional(),
}).strict();
