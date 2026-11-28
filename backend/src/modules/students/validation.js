import { z } from "zod";
import { HttpError } from "../../shared/errors.js";

export const id = z.string().uuid();

export const listSchema = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  status: z.enum([
    "ACTIVE", "SUSPENDED", "COMPLETED", "WITHDRAWN"
  ]).optional(),
  sessionId: id.optional(),
  classId: id.optional(),
  courseId: id.optional()
}).strict();

export const guardianSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254)
    .transform(v => v.toLowerCase()),
  phone: z.string().trim().min(7).max(25)
    .regex(/^[0-9+()\s-]+$/),
  occupation: z.string().trim().max(120).optional(),
  relationship: z.enum([
    "FATHER", "MOTHER", "LEGAL_GUARDIAN", "OTHER"
  ]),
  primaryContact: z.boolean().default(false)
}).strict();

export const linkSchema = z.object({
  guardianId: id,
  relationship: z.enum([
    "FATHER", "MOTHER", "LEGAL_GUARDIAN", "OTHER"
  ]),
  primaryContact: z.boolean().default(false)
}).strict();

export const statusSchema = z.object({
  status: z.enum([
    "ACTIVE", "SUSPENDED", "COMPLETED", "WITHDRAWN"
  ]),
  remarks: z.string().trim().min(3).max(1000)
}).strict();

export function parse(schema, value) {
  const result = schema.safeParse(value);

  if (!result.success) {
    throw new HttpError(
      400,
      "VALIDATION_ERROR",
      result.error.issues.map(i =>
        `${i.path.join(".")}: ${i.message}`
      ).join("; ")
    );
  }

  return result.data;
}
