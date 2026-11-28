import { z } from "zod";
import { HttpError } from "../../../shared/errors.js";
import { id, parse } from "../validation.js";
import { wrap, safeUser, enrollment, audit } from "../route-helpers.js";

export function registerMembershipReauthorization(router, db) {
  router.post("/memberships/:userId/reauthorize",
    wrap(async (req, res) => {
      const userId = parse(id, req.params.userId);
      const instituteId = req.tenant.instituteId;

      const input = parse(z.object({
        remarks: z.string().trim().min(3).max(1000)
      }).strict(), req.body);

      await db.$transaction(async tx => {
        const membership = await tx.tenantMembership.findFirst({
          where: {
            instituteId,
            userId,
            status: "SUSPENDED",
            role: { in: ["STUDENT", "PARENT"] }
          },
          include: {
            user: { select: safeUser }
          }
        });

        if (!membership) {
          throw new HttpError(
            404, "NOT_FOUND",
            "Eligible suspended membership not found"
          );
        }

        const permissionCode = membership.role === "STUDENT"
          ? "students.update"
          : "parents.update";

        const permission = await tx.permission.findUnique({
          where: { code: permissionCode }
        });

        if (!permission) {
          throw new HttpError(
            403, "ACCESS_DENIED",
            "Required permission unavailable"
          );
        }

        if (membership.user.status !== "ACTIVE" ||
            !membership.user.emailVerifiedAt) {
          throw new HttpError(
            409, "VERIFICATION_REQUIRED",
            "Verified active account required"
          );
        }

        const eligible = membership.role === "STUDENT"
          ? await tx.studentEnrollment.count({
              where: {
                instituteId,
                status: "ACTIVE",
                student: { userId }
              }
            })
          : await tx.studentGuardian.count({
              where: {
                instituteId,
                active: true,
                guardian: { userId },
                enrollment: { status: "ACTIVE" }
              }
            });

        if (!eligible) {
          throw new HttpError(
            409, "NO_ACTIVE_ENROLLMENT",
            "No eligible active enrollment"
          );
        }

        const updated = await tx.tenantMembership.updateMany({
          where: {
            id: membership.id,
            instituteId,
            status: "SUSPENDED"
          },
          data: { status: "ACTIVE" }
        });

        if (updated.count !== 1) {
          throw new HttpError(
            409, "CONCURRENT_UPDATE",
            "Membership changed. Refresh and try again."
          );
        }

        await audit(
          tx, req,
          "MEMBERSHIP_REAUTHORIZED",
          "TenantMembership",
          membership.id,
          { remarks: input.remarks }
        );

      }, { isolationLevel: "Serializable" });

      res.json({
        message: "Membership reauthorized successfully"
      });
    })
  );
}
