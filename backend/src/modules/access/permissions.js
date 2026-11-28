import { HttpError } from "../../shared/errors.js";

export function requirePermission(db, permissionCode) {
  return async function (req, res, next) {
    try {
      if (!req.user) {
        throw new HttpError(401, "UNAUTHENTICATED", "Authentication required");
      }

      if (!req.tenant) {
        throw new HttpError(
          403,
          "TENANT_ACCESS_DENIED",
          "Institution access denied",
        );
      }

      const membership = await db.tenantMembership.findFirst({
        where: {
          id: req.tenant.membershipId,
          instituteId: req.tenant.instituteId,
          userId: req.user.id,
          status: "ACTIVE",
        },
        select: {
          id: true,
          role: true,
        },
      });

      if (!membership) {
        throw new HttpError(
          403,
          "TENANT_ACCESS_DENIED",
          "Active membership required",
        );
      }

      const permission = await db.permission.findUnique({
        where: {
          code: permissionCode,
        },
        select: {
          id: true,
        },
      });

      if (!permission) {
        throw new HttpError(
          403,
          "UNKNOWN_PERMISSION",
          "Permission is not configured",
        );
      }

      if (membership.role === "INSTITUTE_ADMIN") {
        return next();
      }

      const assignment = await db.membershipRole.findFirst({
        where: {
          membershipId: membership.id,
          instituteId: req.tenant.instituteId,
          role: {
            instituteId: req.tenant.instituteId,
            active: true,
            permissions: {
              some: {
                permissionId: permission.id,
              },
            },
          },
        },
        select: {
          id: true,
        },
      });

      if (!assignment) {
        throw new HttpError(
          403,
          "INSUFFICIENT_PERMISSIONS",
          "You do not have permission to perform this action",
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}
