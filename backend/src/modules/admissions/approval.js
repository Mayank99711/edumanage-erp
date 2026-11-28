import {validateCollegeIntake} from './college.js';
import {institutionPolicy,assertAdmissionMode} from '../platform/institution-policy.js';
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { HttpError } from "../../shared/errors.js";
import { hashPassword, generateToken } from "../access/crypto.js";

const approvalSchema = z.object({
  sectionId: z.string().uuid().nullable().optional(),
  batchId: z.string().uuid().nullable().optional(),
  remarks: z.string().trim().min(3).max(2000)
}).strict();

export function approveApplication(db) {
  return async (req, res, next) => {
    try {
      const parsed = approvalSchema.safeParse(req.body);

      if (!parsed.success) {
        throw new HttpError(
          400,
          "VALIDATION_ERROR",
          parsed.error.issues.map(i => i.message).join("; ")
        );
      }

      const input = parsed.data;
      const instituteId = req.tenant.instituteId;
      const applicationId = req.params.id;

      if (!z.string().uuid().safeParse(applicationId).success) {
        throw new HttpError(
          400, "INVALID_ID", "Invalid application ID"
        );
      }

      const passwordHash = await hashPassword(generateToken());

      const data = await db.$transaction(async tx => {
        const application = await tx.admissionApplication.findFirst({
          where: {
            id: applicationId,
            instituteId
          }
        });

        if (!application) {
          throw new HttpError(
            404, "NOT_FOUND", "Application not found"
          );
        }

        if (application.status !== "UNDER_REVIEW") {
          throw new HttpError(
            409,
            "INVALID_TRANSITION",
            "Only applications under review can be approved"
          );
        }

        const session = await tx.academicSession.findFirst({
          where: {
            id: application.sessionId,
            instituteId,
            active: true,
            closed: false
          }
        });

        if (!session) {
          throw new HttpError(
            409, "SESSION_UNAVAILABLE",
            "Academic session is unavailable"
          );
        }

        const policy=await institutionPolicy(tx,instituteId);
        assertAdmissionMode(policy.academicMode,application);
        if(application.collegeSemesterId){
          if(input.sectionId||input.batchId)throw new HttpError(400,'INVALID_ALLOCATION','College admission does not use school sections or coaching batches');
          await validateCollegeIntake(tx,instituteId,application.sessionId,application.collegeSemesterId);
        } else if (application.classId) {
          if (!input.sectionId || input.batchId) {
            throw new HttpError(
              400, "INVALID_ALLOCATION",
              "Select a valid section for school admission"
            );
          }

          const academicClass = await tx.academicClass.findFirst({
            where: {
              id: application.classId,
              instituteId,
              sessionId: application.sessionId,
              active: true
            }
          });

          const section = await tx.academicSection.findFirst({
            where: {
              id: input.sectionId,
              instituteId,
              classId: application.classId,
              active: true
            }
          });

          if (!academicClass || !section) {
            throw new HttpError(
              400, "INVALID_SECTION",
              "Class or section is unavailable"
            );
          }

          const occupied = await tx.studentEnrollment.count({
            where: {
              instituteId,
              sectionId: section.id,
              status: { in: ["ACTIVE", "SUSPENDED"] }
            }
          });

          if (section.capacity !== null &&
              occupied >= section.capacity) {
            throw new HttpError(
              409, "CAPACITY_REACHED", "Section is full"
            );
          }

        } else if (application.courseId) {
          if (!input.batchId || input.sectionId) {
            throw new HttpError(
              400, "INVALID_ALLOCATION",
              "Select a valid batch for course admission"
            );
          }

          const course = await tx.academicCourse.findFirst({
            where: {
              id: application.courseId,
              instituteId,
              active: true
            }
          });

          const batch = await tx.courseBatch.findFirst({
            where: {
              id: input.batchId,
              instituteId,
              courseId: application.courseId,
              sessionId: application.sessionId,
              active: true
            }
          });

          if (!course || !batch) {
            throw new HttpError(
              400, "INVALID_BATCH",
              "Course or batch is unavailable"
            );
          }

          const occupied = await tx.studentEnrollment.count({
            where: {
              instituteId,
              batchId: batch.id,
              status: { in: ["ACTIVE", "SUSPENDED"] }
            }
          });

          if (batch.capacity !== null &&
              occupied >= batch.capacity) {
            throw new HttpError(
              409, "CAPACITY_REACHED", "Batch is full"
            );
          }

        } else {
          throw new HttpError(
            400, "INVALID_APPLICATION",
            "Application has no academic allocation"
          );
        }

        const existingUser = await tx.user.findUnique({
          where: { email: application.email },
          select: { id: true }
        });

        // Never attach an unverified public application
        // to an existing user account.
        if (existingUser) {
          throw new HttpError(
            409, "IDENTITY_VERIFICATION_REQUIRED",
            "Existing account requires verified identity linking"
          );
        }

        const user = await tx.user.create({
          data: {
            email: application.email,
            fullName: application.applicantName,
            passwordHash,
            status: "PENDING",
            platformRole: "USER"
          }
        });

        const student = await tx.studentProfile.create({
          data: {
            userId: user.id,
            fullName: application.applicantName,
            phone: application.phone,
            dateOfBirth: application.dateOfBirth,
            address: application.address
          }
        });

        await tx.tenantMembership.create({
          data: {
            userId: user.id,
            instituteId,
            role: "STUDENT",
            status: "PENDING"
          }
        });

        const enrollment = await tx.studentEnrollment.create({
          data: {
            instituteId,
            studentId: student.id,
            applicationId,
            studentCode: `STU-${randomUUID().toUpperCase()}`,
            sessionId: application.sessionId,
            classId: application.classId,
            sectionId: input.sectionId || null,
            courseId: application.courseId,
            collegeSemesterId: application.collegeSemesterId || null,
            batchId: input.batchId || null,
            status: "ACTIVE"
          }
        });

        const updated = await tx.admissionApplication.updateMany({
          where: {
            id: applicationId,
            instituteId,
            status: "UNDER_REVIEW"
          },
          data: {
            status: "APPROVED",
            reviewRemarks: input.remarks,
            reviewedBy: req.user.id,
            reviewedAt: new Date()
          }
        });

        if (updated.count !== 1) {
          throw new HttpError(
            409, "CONCURRENT_UPDATE",
            "Application changed. Refresh and try again."
          );
        }

        await tx.admissionStatusHistory.create({
          data: {
            applicationId,
            instituteId,
            previousStatus: "UNDER_REVIEW",
            newStatus: "APPROVED",
            remarks: input.remarks,
            changedBy: req.user.id
          }
        });

        await tx.auditLog.create({
          data: {
            actorId: req.user.id,
            instituteId,
            action: "ADMISSION_APPROVED",
            entityType: "AdmissionApplication",
            entityId: applicationId,
            requestId: req.id
          }
        });

        await tx.auditLog.create({
          data: {
            actorId: req.user.id,
            instituteId,
            action: "STUDENT_ENROLLED",
            entityType: "StudentEnrollment",
            entityId: enrollment.id,
            requestId: req.id
          }
        });

        return {
          applicationId,
          enrollmentId: enrollment.id,
          studentId: student.id,
          studentCode: enrollment.studentCode,
          admissionStatus: "APPROVED",
          accountStatus: "PENDING"
        };

      }, {
        isolationLevel: "Serializable",
        timeout: 15000
      });

      res.status(201).json({ data });

    } catch (error) {
      next(error);
    }
  };
}
