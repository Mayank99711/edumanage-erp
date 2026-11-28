import { Router } from "express";
import { z } from "zod";
import { HttpError } from "../../shared/errors.js";
import {
  requireAuth,
  requireTenantMembership,
  requireTenantRole
} from "../access/authorization.js";
import { requirePermission } from "../access/permissions.js";

const inputSchema = z.object({
  remarks: z.string().trim().min(3).max(1000)
}).strict();

export function employeeAccessRoutes(db, origin) {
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

  router.post(
    "/:employeeId/authorize",
    requirePermission(db, "employees.update"),
    async (req, res, next) => {
      try {
        const id = z.string().uuid().safeParse(
          req.params.employeeId
        );

        const input = inputSchema.safeParse(req.body);

        if (!id.success || !input.success) {
          throw new HttpError(
            400,
            "VALIDATION_ERROR",
            "Valid employee ID and remarks are required"
          );
        }

        const instituteId = req.tenant.instituteId;

        const result = await db.$transaction(async tx => {
          const employee = await tx.employee.findFirst({
            where: {
              id: id.data,
              instituteId,
              active: true
            },
            include: {
              membership: {
                include: {
                  user: {
                    select: {
                      id: true,
                      status: true,
                      emailVerifiedAt: true
                    }
                  },
                  assignedRoles: {
                    include: {
                      role: true
                    }
                  }
                }
              }
            }
          });

          if (!employee) {
            throw new HttpError(
              404,
              "NOT_FOUND",
              "Active employee not found"
            );
          }

          const membership = employee.membership;

          if (
            membership.role !== "EMPLOYEE" ||
            membership.status !== "PENDING"
          ) {
            throw new HttpError(
              409,
              "MEMBERSHIP_NOT_ELIGIBLE",
              "Employee membership is not pending"
            );
          }

          if (
            membership.user.status !== "ACTIVE" ||
            !membership.user.emailVerifiedAt
          ) {
            throw new HttpError(
              409,
              "ACCOUNT_NOT_ACTIVATED",
              "Employee must activate the account first"
            );
          }

          const activeRoles = membership.assignedRoles.filter(
            assignment =>
              assignment.role.active &&
              assignment.role.instituteId === instituteId
          );

          if (!activeRoles.length) {
            throw new HttpError(
              409,
              "ROLE_REQUIRED",
              "Assign an active institutional role first"
            );
          }

          const updated = await tx.tenantMembership.updateMany({
            where: {
              id: membership.id,
              instituteId,
              status: "PENDING",
              role: "EMPLOYEE"
            },
            data: {
              status: "ACTIVE"
            }
          });

          if (updated.count !== 1) {
            throw new HttpError(
              409,
              "MEMBERSHIP_CONFLICT",
              "Employee membership changed"
            );
          }

          await tx.auditLog.create({
            data: {
              actorId: req.user.id,
              instituteId,
              action: "EMPLOYEE_MEMBERSHIP_ACTIVATED",
              entityType: "Employee",
              entityId: employee.id,
              requestId: req.id,
              metadata: {
                previousStatus: "PENDING",
                newStatus: "ACTIVE",
                remarks: input.data.remarks
              }
            }
          });

          return {
            employeeId: employee.id,
            membershipStatus: "ACTIVE"
          };
        }, {
          isolationLevel: "Serializable"
        });

        return res.status(200).json({
          message: "Employee access authorized successfully",
          data: result
        });

      } catch (error) {
        if (error.code === "P2034") {
          return next(new HttpError(
            409,
            "MEMBERSHIP_CONFLICT",
            "Concurrent update detected. Please retry."
          ));
        }

        next(error);
      }
    }
  );

  return router;
}
