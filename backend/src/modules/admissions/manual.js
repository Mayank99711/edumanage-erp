import {guardianContact} from "./guardian-contact.js";
import { randomUUID } from "node:crypto";
import { HttpError } from "../../shared/errors.js";

// Called only after strict request parsing and tenant-scoped selection validation.
export async function createManualApplication(tx, { instituteId, actorId, requestId, input }) {
  if (!instituteId || !actorId) throw new HttpError(403, "ACCESS_DENIED", "Authenticated institution administrator required");
  const contact=guardianContact(input);
  const duplicate = await tx.admissionApplication.findFirst({ where: {
    instituteId, email: input.email, sessionId: input.sessionId,
    classId: input.classId || null, courseId: input.courseId || null, collegeSemesterId: input.collegeSemesterId || null,
    status: { in: ["PENDING", "UNDER_REVIEW", "ADDITIONAL_INFORMATION_REQUIRED", "APPROVED"] }
  }, select: { id: true } });
  if (duplicate) throw new HttpError(409, "DUPLICATE_APPLICATION", "An application already exists for this student, session and program. Search the admissions list before creating another.");
  const data = await tx.admissionApplication.create({ data: {
    ...contact, applicantName: input.applicantName, email: input.email, phone: input.phone,
    dateOfBirth: input.dateOfBirth, address: input.address, previousSchool: input.previousSchool || null,
    sessionId: input.sessionId, classId: input.classId || null, courseId: input.courseId || null, collegeSemesterId: input.collegeSemesterId || null,
    instituteId, applicationNo: `ADM-${randomUUID().toUpperCase()}`, status: "PENDING"
  }});
  await tx.admissionStatusHistory.create({ data: { instituteId, applicationId: data.id,
    newStatus: "PENDING", changedBy: actorId, remarks: "Application entered by institution administrator" }});
  await tx.auditLog.create({ data: { instituteId, actorId, requestId, action: "ADMISSION_MANUAL_CREATED",
    entityType: "AdmissionApplication", entityId: data.id }});
  return data;
}
