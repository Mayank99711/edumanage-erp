import { z } from "zod";
import { HttpError } from "../../shared/errors.js";

export const id = z.string().uuid();

const base = {
  name: z.string().trim().min(2).max(120),
  code: z.string().trim().min(2).max(40)
    .regex(/^[A-Za-z0-9_-]+$/)
    .transform(v => v.toUpperCase())
};

const description = z.string().trim().max(1000).nullable().optional();
const date = z.string().datetime().transform(v => new Date(v));
const capacity = z.number().int().positive().max(100000).nullable().optional();

const categoryType = z.enum([
  "COURSE", "EXAM", "TRAINING", "ACTIVITY",
  "EXPENSE", "DOCUMENT", "ENQUIRY_SOURCE", "LIBRARY_BOOK"
]);

export const definitions = {
  categories: {
    model: "operationalCategory",
    schema: z.object({
      ...base,
      type: categoryType,
      description,
      parentId: id.nullable().optional()
    }).strict(),
    immutable: ["type", "parentId"]
  },
  "academic-sessions": {
    model: "academicSession",
    permission: "academic_sessions",
    schema: z.object({
      ...base,
      startDate: date,
      endDate: date
    }).strict(),
    immutable: []
  },
  classes: {
    model: "academicClass",
    schema: z.object({
      ...base,
      sessionId: id
    }).strict(),
    immutable: ["sessionId"]
  },
  sections: {
    model: "academicSection",
    schema: z.object({
      ...base,
      name: z.string().trim().min(1).max(120),
      code: z.string().trim().min(1).max(40).regex(/^[A-Za-z0-9_-]+$/).transform(v => v.toUpperCase()),
      classId: id,
      capacity
    }).strict(),
    immutable: ["classId"]
  },
  subjects: {
    model: "academicSubject",
    schema: z.object({
      ...base,
      description
    }).strict(),
    immutable: []
  },
  courses: {
    model: "academicCourse",
    schema: z.object({
      ...base,
      description,
      categoryId: id.nullable().optional(),
      durationDays: z.number().int().positive().max(36500).nullable().optional()
    }).strict(),
    immutable: []
  },
  batches: {
    model: "courseBatch",
    schema: z.object({
      ...base,
      courseId: id,
      sessionId: id,
      startDate: date,
      endDate: date,
      capacity
    }).strict(),
    immutable: ["courseId", "sessionId"]
  }
};

export function parse(schema, input) {
  const result = schema.safeParse(input);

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

export const querySchema = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  status: z.enum(["all", "active", "inactive"]).default("all"),
  type: categoryType.optional(),
  classId: id.optional(),
  sessionId: id.optional()
}).strict();

export const subjectAssignmentSchema = z.object({ subjectIds: z.array(id).max(200) }).strict();
export function updateSchemaFor(config) {
  const immutable = Object.fromEntries(config.immutable.map(field => [field, true]));
  return config.schema.omit(immutable).partial().refine(v => Object.keys(v).length > 0);
}
