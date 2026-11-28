import { hashToken } from "./crypto.js";
import { Router } from "express";
import { z } from "zod";
import rateLimit from "express-rate-limit";

import { HttpError } from "../../shared/errors.js";

import {
  requireAuth,
  requireTenantMembership,
  requireTenantRole
} from "./authorization.js";

import { requirePermission } from "./permissions.js";
import { issueActivationToken } from "./activation.js";
import { createEmailService } from "../../shared/email/service.js";

const invitationSchema = z.object({
  identityVerified: z.literal(true),
  remarks: z.string().trim().min(10).max(1000)
}).strict();

const permissions = {
  STUDENT: "students.update",
  PARENT: "parents.update",
  EMPLOYEE: "employees.update"
};

export function invitationRoutes(
  db,
  origin,
  emailService = createEmailService()
) {
  const router = Router({ mergeParams: true });

  router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");

    if (req.get("origin") !== origin) {
      return next(new HttpError(
        403,
        "INVALID_ORIGIN",
        "Request origin is not allowed"
      ));
    }

    next();
  });

  router.use(requireAuth(db));
  router.use(requireTenantMembership(db));
  router.use(requireTenantRole("INSTITUTE_ADMIN"));

  router.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false
  }));

  router.post("/:userId/send", async (req, res, next) => {
    try {
      const userId = z.string().uuid().safeParse(
        req.params.userId
      );

      const input = invitationSchema.safeParse(req.body);

      if (!userId.success || !input.success) {
        throw new HttpError(
          400,
          "VALIDATION_ERROR",
          "Valid user and identity verification are required"
        );
      }

      const membership = await db.tenantMembership.findFirst({
        where: {
          instituteId: req.tenant.instituteId,
          userId: userId.data,
          status: "PENDING",
          role: {
            in: ["STUDENT", "PARENT", "EMPLOYEE"]
          }
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              status: true,
              platformRole: true
            }
          }
        }
      });

      if (!membership) {
        throw new HttpError(
          404,
          "NOT_FOUND",
          "Eligible pending membership not found"
        );
      }

      return requirePermission(
        db,
        permissions[membership.role]
      )(req, res, async error => {
        if (error) return next(error);

        try {
          if (
            membership.user.status !== "PENDING" ||
            membership.user.platformRole !== "USER"
          ) {
            throw new HttpError(
              409,
              "ACCOUNT_NOT_ELIGIBLE",
              "Account is not eligible for activation"
            );
          }

          const instituteId = req.tenant.instituteId;

          let eligible = 0;

          if (membership.role === "STUDENT") {
            eligible = await db.studentEnrollment.count({
              where: {
                instituteId,
                status: "ACTIVE",
                student: {
                  userId: userId.data
                }
              }
            });
          }

          if (membership.role === "STUDENT" && !eligible) {
            const application = await db.hierarchyApplication.findFirst({
              where: { instituteId, membershipId: membership.id, status: "APPROVED",
                node: { active: true, assignments: { some: { instituteId, membershipId: membership.id, role: "LEARNER", active: true } } } },
              select: { id: true }
            });
            eligible = application ? 1 : 0;
          }

          if (membership.role === "PARENT") {
            eligible = await db.studentGuardian.count({
              where: {
                instituteId,
                active: true,
                guardian: {
                  userId: userId.data
                },
                enrollment: {
                  status: "ACTIVE"
                }
              }
            });
          }

          if (membership.role === "EMPLOYEE") {
            eligible = await db.employee.count({
              where: {
                instituteId,
                membershipId: membership.id,
                active: true
              }
            });
          }

          if (!eligible) {
            throw new HttpError(
              409,
              "ACCOUNT_NOT_ELIGIBLE",
              "No eligible institutional record found"
            );
          }

          if (!emailService.enabled) {
            throw new HttpError(
              503,
              "EMAIL_NOT_CONFIGURED",
              "Activation email delivery is not configured"
            );
          }

          await db.auditLog.create({
            data: {
              actorId: req.user.id,
              instituteId,
              action: "ACTIVATION_IDENTITY_CONFIRMED",
              entityType: "User",
              entityId: userId.data,
              requestId: req.id,
              metadata: {
                role: membership.role,
                remarks: input.data.remarks
              }
            }
          });

          const { token, expiresAt } =
            await issueActivationToken(db, userId.data);

          try {
            await emailService.sendActivation({
              email: membership.user.email,
              token
            });
          } catch {
            await db.userActionToken.updateMany({
              where: {
                userId: userId.data,
                type: "ACTIVATE_ACCOUNT",
                tokenHash: hashToken(token),
                usedAt: null
              },
              data: {
                usedAt: new Date()
              }
            });

            throw new HttpError(
              503,
              "EMAIL_DELIVERY_FAILED",
              "Unable to send activation invitation"
            );
          }

          await db.auditLog.create({
            data: {
              actorId: req.user.id,
              instituteId,
              action: "ACTIVATION_EMAIL_ACCEPTED",
              entityType: "User",
              entityId: userId.data,
              requestId: req.id,
              metadata: {
                role: membership.role
              }
            }
          });

          return res.status(202).json({
            message: "Activation invitation accepted by email provider",
            expiresAt
          });

        } catch (error) {
          if (error.code === "P2034") {
            return next(new HttpError(
              409,
              "INVITATION_CONFLICT",
              "Invitation changed. Please retry."
            ));
          }

          next(error);
        }
      });

    } catch (error) {
      next(error);
    }
  });

  return router;
}
