import { z } from "zod";
import { HttpError } from "../../shared/errors.js";

export const branchSchema = z
  .object({
    name: z.string().trim().min(2).max(120),

    code: z
      .string()
      .trim()
      .min(2)
      .max(30)
      .regex(/^[a-zA-Z0-9_-]+$/)
      .transform((value) => value.toUpperCase()),

    address: z.string().trim().max(500).nullable().optional(),

    city: z.string().trim().max(100).nullable().optional(),

    state: z.string().trim().max(100).nullable().optional(),

    postalCode: z.string().trim().max(20).nullable().optional(),

    phone: z.string().trim().max(25).nullable().optional(),

    email: z.string().trim().email().max(254).nullable().optional(),

    active: z.boolean().optional(),
  })
  .strict();

export const updateBranchSchema = branchSchema
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field is required",
  );

export const branchQuerySchema = z
  .object({
    search: z.string().trim().max(100).optional(),

    page: z.coerce.number().int().min(1).max(10000).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(20),

    status: z.enum(["active", "inactive", "all"]).default("all"),
  })
  .strict();

export function validate(schema, input) {
  const result = schema.safeParse(input);

  if (!result.success) {
    throw new HttpError(
      400,
      "VALIDATION_ERROR",
      result.error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("; "),
    );
  }

  return result.data;
}
