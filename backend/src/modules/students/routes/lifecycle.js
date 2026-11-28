import { HttpError } from "../../../shared/errors.js";
import { requirePermission } from "../../access/permissions.js";
import { id, statusSchema, parse } from "../validation.js";
import { wrap, safeUser, enrollment, audit } from "../route-helpers.js";

export function registerStudentLifecycle(router, db) {
  router.patch("/:id/status",
    requirePermission(db, "students.update"),
    wrap(async (req, res) => {
      const enrollmentId = parse(id, req.params.id);
      const input = parse(statusSchema, req.body);
      const instituteId = req.tenant.instituteId;

      const allowed = {
        ACTIVE: ["SUSPENDED", "COMPLETED", "WITHDRAWN"],
        SUSPENDED: ["ACTIVE", "WITHDRAWN"],
        COMPLETED: [],
        WITHDRAWN: []
      };

      const data = await db.$transaction(async tx => {
        const current = await enrollment(
          tx, instituteId, enrollmentId
        );

        if (!(allowed[current.status] || []).includes(input.status)) {
          throw new HttpError(
            409, "INVALID_TRANSITION",
            "Enrollment status transition is not allowed"
          );
        }

        if (input.status === "ACTIVE") {
          const session = await tx.academicSession.findFirst({
            where: {
              id: current.sessionId,
              instituteId,
              active: true,
              closed: false
            }
          });

          if (!session) {
            throw new HttpError(
              409, "SESSION_UNAVAILABLE",
              "Academic session unavailable"
            );
          }

          const allocation = current.sectionId
            ? await tx.academicSection.findFirst({
                where: {
                  id: current.sectionId,
                  instituteId,
                  classId: current.classId,
                  active: true
                }
              })
            : current.batchId
              ? await tx.courseBatch.findFirst({
                  where: {
                    id: current.batchId,
                    instituteId,
                    courseId: current.courseId,
                    sessionId: current.sessionId,
                    active: true
                  }
                })
              : null;

          if (!allocation) {
            throw new HttpError(
              409, "ALLOCATION_UNAVAILABLE",
              "Academic allocation unavailable"
            );
          }
        }

        const updated = await tx.studentEnrollment.updateMany({
          where: {
            id: enrollmentId,
            instituteId,
            status: current.status
          },
          data: { status: input.status }
        });

        if (updated.count !== 1) {
          throw new HttpError(
            409, "CONCURRENT_UPDATE", "Refresh and try again"
          );
        }

        const remaining = await tx.studentEnrollment.count({
          where: {
            instituteId,
            studentId: current.studentId,
            status: "ACTIVE"
          }
        });

        if (remaining === 0) {
          await tx.tenantMembership.updateMany({
            where: {
              instituteId,
              userId: current.student.userId,
              role: "STUDENT",
              status: { in: ["ACTIVE", "PENDING"] }
            },
            data: { status: "SUSPENDED" }
          });
        }

        await audit(
          tx, req,
          "STUDENT_STATUS_CHANGED",
          "StudentEnrollment",
          enrollmentId,
          {
            previousStatus: current.status,
            newStatus: input.status,
            remarks: input.remarks
          }
        );

        return tx.studentEnrollment.findFirst({
          where: { id: enrollmentId, instituteId }
        });
      }, { isolationLevel: "Serializable" });

      res.json({ data });
    })
  );

  // Activate verified student membership
  router.post("/:id/activate-membership",
    requirePermission(db, "students.update"),
    wrap(async (req, res) => {
      const enrollmentId = parse(id, req.params.id);
      const instituteId = req.tenant.instituteId;

      await db.$transaction(async tx => {
        const current = await enrollment(
          tx, instituteId, enrollmentId
        );

        const user = await tx.user.findUnique({
          where: { id: current.student.userId },
          select: safeUser
        });

        if (current.status !== "ACTIVE" ||
            user?.status !== "ACTIVE" ||
            !user.emailVerifiedAt) {
          throw new HttpError(
            409, "ACTIVATION_NOT_ALLOWED",
            "Active enrollment and verified account required"
          );
        }

        const updated = await tx.tenantMembership.updateMany({
          where: {
            instituteId,
            userId: user.id,
            role: "STUDENT",
            status: "PENDING"
          },
          data: { status: "ACTIVE" }
        });

        if (updated.count !== 1) {
          throw new HttpError(
            409, "MEMBERSHIP_NOT_ELIGIBLE",
            "No eligible pending student membership"
          );
        }

        await audit(
          tx, req,
          "STUDENT_MEMBERSHIP_ACTIVATED",
          "StudentEnrollment",
          enrollmentId
        );
      }, { isolationLevel: "Serializable" });

      res.json({ message: "Student membership activated" });
    })
  );

  // Create and link a new guardian
}
