import { HttpError } from "../../shared/errors.js";
import { findActive, countRelated } from "./repositories/academic.repository.js";

export async function parent(tx, model, instituteId, recordId, extra = {}) {
  const record = await findActive(tx, model, instituteId, recordId, extra);

  if (!record) {
    throw new HttpError(400, "INVALID_REFERENCE",
      "Referenced record is unavailable");
  }

  return record;
}

export async function validateReferences(tx, resource, instituteId, data) {
  if (data.startDate && data.endDate &&
      data.startDate >= data.endDate) {
    throw new HttpError(400, "INVALID_DATE_RANGE",
      "End date must be after start date");
  }

  if (resource === "courses" && data.categoryId) {
    await parent(tx, "operationalCategory", instituteId, data.categoryId, { type: "COURSE" });
  }

  if (resource === "categories" && data.parentId) {
    await parent(tx, "operationalCategory",
      instituteId, data.parentId, { type: data.type, parentId: null });
  }

  if (resource === "classes" || resource === "batches") {
    const session = await parent(tx, "academicSession",
      instituteId, data.sessionId, { closed: false });

    if (resource === "batches" &&
        (data.startDate < session.startDate ||
         data.endDate > session.endDate)) {
      throw new HttpError(400, "INVALID_BATCH_DATES",
        "Batch dates must be within the academic session");
    }
  }

  if (resource === "sections") {
    const cls = await parent(tx, "academicClass",
      instituteId, data.classId);

    await parent(tx, "academicSession",
      instituteId, cls.sessionId, { closed: false });
  }

  if (resource === "batches") {
    await parent(tx, "academicCourse",
      instituteId, data.courseId);
  }
}

export async function checkDependencies(tx, resource, instituteId, recordId) {
  const relations = {
    categories: [["operationalCategory", "parentId"], ["academicCourse", "categoryId"]],
    "academic-sessions": [
      ["academicClass", "sessionId"],
      ["courseBatch", "sessionId"]
    ],
    classes: [["academicSection", "classId"]],
    courses: [["courseBatch", "courseId"]]
  };

  for (const [model, field] of relations[resource] || []) {
    const count = await countRelated(tx, model, instituteId, field, recordId, true);

    if (count) {
      throw new HttpError(409, "ACTIVE_DEPENDENCIES",
        "Deactivate dependent records first");
    }
  }

  const mappings = {
    classes: [["classSubject", "classId"]],
    courses: [["courseSubject", "courseId"]],
    subjects: [
      ["classSubject", "subjectId"],
      ["courseSubject", "subjectId"]
    ]
  };

  for (const [model, field] of mappings[resource] || []) {
    const count = await countRelated(tx, model, instituteId, field, recordId, false);

    if (count) {
      throw new HttpError(409, "SUBJECT_ASSIGNMENTS_EXIST",
        "Remove subject assignments first");
    }
  }
}
