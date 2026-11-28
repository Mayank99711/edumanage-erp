import { z } from 'zod';
import { HttpError } from '../../shared/errors.js';

export function enrollmentQuery(value, completed = false) {
  const parsed = z.object({
    page: z.coerce.number().int().min(1).max(10000).default(1),
    limit: z.coerce.number().int().min(1).max(completed ? 50 : 100).default(completed ? 12 : 20),
    studentId: z.string().uuid().optional()
  }).strict().safeParse(value);
  if (!parsed.success) throw new HttpError(400, 'VALIDATION_ERROR', 'Invalid pagination');
  return parsed.data;
}
export function enrollmentId(value) {
  const parsed = z.string().uuid().safeParse(value);
  if (!parsed.success) throw new HttpError(400, 'INVALID_ID', 'Invalid enrollment ID');
  return parsed.data;
}
