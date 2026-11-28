import { HttpError } from "../../shared/errors.js";
import { hashToken } from "./crypto.js";

export const SESSION_COOKIE = "edumanage_session";

export function requireAuth(db) {
  return async function (req, res, next) {
    try {
      const token = req.cookies?.[SESSION_COOKIE];

      if (!token || typeof token !== "string") {
        throw new HttpError(401, "UNAUTHENTICATED", "Authentication required");
      }

      const session = await db.authSession.findUnique({
        where: {
          tokenHash: hashToken(token),
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              fullName: true,
              status: true,
              platformRole: true,
              emailVerifiedAt: true,
            },
          },
        },
      });

      if (
        !session ||
        session.revokedAt ||
        session.expiresAt <= new Date() ||
        session.user.status !== "ACTIVE"
      ) {
        throw new HttpError(
          401,
          "INVALID_SESSION",
          "Session is invalid or expired",
        );
      }

      req.user = session.user;
      req.sessionId = session.id;

      next();
    } catch (error) {
      next(error);
    }
  };
}

export function requirePlatformRole(...roles) {
  return function (req, res, next) {
    if (!req.user) {
      return next(
        new HttpError(401, "UNAUTHENTICATED", "Authentication required"),
      );
    }

    if (!roles.includes(req.user.platformRole)) {
      return next(new HttpError(403, "FORBIDDEN", "Insufficient permissions"));
    }

    next();
  };
}

export function requireTenantMembership(db) {
  return async function (req, res, next) {
    try {
      if (!req.user) {
        throw new HttpError(401, "UNAUTHENTICATED", "Authentication required");
      }

      const instituteId = req.params.instituteId;

      if (!instituteId) {
        throw new HttpError(
          400,
          "TENANT_REQUIRED",
          "Institution identifier is required",
        );
      }

      const membership = await db.tenantMembership.findUnique({
        where: {
          userId_instituteId: {
            userId: req.user.id,
            instituteId,
          },
        },
      });

      if (!membership || membership.status !== "ACTIVE" ||
          membership.instituteId !== instituteId || membership.userId !== req.user.id) {
        throw new HttpError(
          403,
          "TENANT_ACCESS_DENIED",
          "Institution access denied",
        );
      }

      // Employee lifecycle applies to every tenant API, not only the workspace screen.
      if (["EMPLOYEE", "TEACHER", "BRANCH_ADMIN", "PRINCIPAL", "ACCOUNTANT", "RECEPTIONIST", "HR_MANAGER"].includes(membership.role)) {
        const employee = await db.employee.findFirst({where:{instituteId,membershipId:membership.id,active:true,OR:[{branchId:null},{branch:{instituteId,active:true}}],membership:{userId:req.user.id,status:"ACTIVE",user:{status:"ACTIVE",emailVerifiedAt:{not:null}},assignedRoles:{some:{instituteId,role:{instituteId,active:true}}}}},select:{id:true}});
        if (!employee) throw new HttpError(403,"EMPLOYEE_ACCESS_DENIED","Active verified employee, branch and assigned role required");
      }

      req.tenant = {
        instituteId: membership.instituteId,
        membershipId: membership.id,
        userId: req.user.id,
        role: membership.role,
      };
      next();
    } catch (error) {
      next(error);
    }
  };
}
export function requireTenantRole(...roles) {
  return function (req, res, next) {
    if (!req.user) {
      return next(
        new HttpError(401, "UNAUTHENTICATED", "Authentication required"),
      );
    }

    if (!req.tenant) {
      return next(
        new HttpError(403, "TENANT_ACCESS_DENIED", "Institution access denied"),
      );
    }

    if (!roles.includes(req.tenant.role)) {
      return next(
        new HttpError(
          403,
          "INSUFFICIENT_PERMISSIONS",
          "You do not have permission to perform this action",
        ),
      );
    }

    next();
  };
}
