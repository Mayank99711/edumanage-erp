import { registerWebsiteRoutes } from "./website-routes.js";
import { Router } from "express";
import { z } from "zod";
import { HttpError } from "../../shared/errors.js";
import {
  requireAuth,
  requireTenantMembership,
  requireTenantRole
} from "../access/authorization.js";
import { requirePermission } from "../access/permissions.js";
import {
  hashPassword,
  normalizeEmail,
  generateToken,
  hashToken
} from "../access/crypto.js";

const wrap = fn => (req, res, next) =>
  Promise.resolve().then(() => fn(req, res)).catch(next);

const id = z.string().uuid();
const roleSchema = z.object({
  name: z.string().trim().min(2).max(100),
  code: z.string().trim().min(2).max(40)
    .regex(/^[A-Za-z0-9_-]+$/)
    .transform(v => v.toUpperCase()),
  description: z.string().max(500).optional(),
  permissionIds: z.array(id).max(200),
  active: z.boolean().optional()
}).strict();

const employeeSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  employeeCode: z.string().trim().min(2).max(30)
    .regex(/^[A-Za-z0-9_-]+$/)
    .transform(v => v.toUpperCase()),
  department: z.string().trim().min(2).max(100),
  designation: z.string().trim().min(2).max(100),
  phone: z.string().max(25).optional(),
  branchId: id.nullable().optional(),
  joiningDate: z.string().datetime(),
  roleIds: z.array(id).max(30)
}).strict();

const employeeUpdateSchema = employeeSchema.pick({
  department: true,
  designation: true,
  phone: true,
  branchId: true,
  joiningDate: true,
  roleIds: true
}).partial().refine(v => Object.keys(v).length > 0);

function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new HttpError(400, "VALIDATION_ERROR",
      result.error.issues.map(i =>
        `${i.path.join(".")}: ${i.message}`).join("; "));
  }
  return result.data;
}

function notFound(message) {
  throw new HttpError(404, "NOT_FOUND", message);
}

async function audit(tx, req, action, entityType, entityId) {
  await tx.auditLog.create({
    data: {
      actorId: req.user.id,
      instituteId: req.tenant.instituteId,
      action,
      entityType,
      entityId,
      requestId: req.id
    }
  });
}

async function checkPermissions(tx, ids) {
  const unique = [...new Set(ids)];
  const count = await tx.permission.count({
    where: { id: { in: unique } }
  });
  if (count !== unique.length) {
    throw new HttpError(400, "INVALID_PERMISSIONS",
      "One or more permissions are invalid");
  }
  return unique;
}

async function checkRoles(tx, instituteId, ids) {
  const unique = [...new Set(ids)];
  const count = await tx.instituteRole.count({
    where: {
      instituteId,
      active: true,
      id: { in: unique }
    }
  });
  if (count !== unique.length) {
    throw new HttpError(400, "INVALID_ROLES",
      "One or more roles are invalid or inactive");
  }
  return unique;
}

async function checkBranch(tx, instituteId, branchId) {
  if (!branchId) return;
  const branch = await tx.branch.findFirst({
    where: { id: branchId, instituteId, active: true }
  });
  if (!branch) {
    throw new HttpError(400, "INVALID_BRANCH",
      "Branch is invalid or inactive");
  }
}

const employeeInclude = {
  branch: true,
  membership: {
    select: {
      id: true,
      status: true,
      role: true,
      user: {
        select: {
          id: true,
          fullName: true,
          email: true,
          status: true
        }
      },
      assignedRoles: {
        include: { role: true }
      }
    }
  }
};

export function instituteAdminRoutes(db, origin) {
  const router = Router({ mergeParams: true });

  router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method)
        && req.get("origin") !== origin) {
      return next(new HttpError(403, "INVALID_ORIGIN",
        "Request origin is not allowed"));
    }
    next();
  });

  router.use(requireAuth(db));
  router.use(requireTenantMembership(db));

  // Administrative operations remain restricted to
  // Institute Admin until delegated scopes are implemented.
  router.use(requireTenantRole("INSTITUTE_ADMIN"));
  registerWebsiteRoutes(router, db);

  router.get("/overview",
    requirePermission(db, "dashboard.view"),
    wrap(async (req, res) => {
      const instituteId = req.tenant.instituteId;
      const [branches, employees, roles] = await Promise.all([
        db.branch.count({ where: { instituteId, active: true } }),
        db.employee.count({ where: { instituteId, active: true } }),
        db.instituteRole.count({ where: { instituteId, active: true } })
      ]);
      res.json({ data: { branches, employees, roles } });
    })
  );

  router.get("/permissions",
    requirePermission(db, "roles.view"),
    wrap(async (req, res) => {
      const items = await db.permission.findMany({
        orderBy: [{ module: "asc" }, { action: "asc" }]
      });
      res.json({ items });
    })
  );

  router.get("/roles",
    requirePermission(db, "roles.view"),
    wrap(async (req, res) => {
      const items = await db.instituteRole.findMany({
        where: { instituteId: req.tenant.instituteId },
        include: { permissions: true },
        orderBy: { name: "asc" }
      });
      res.json({ items });
    })
  );

  router.post("/roles",
    requirePermission(db, "roles.create"),
    wrap(async (req, res) => {
      const { permissionIds, ...input } = parse(roleSchema, req.body);
      const instituteId = req.tenant.instituteId;

      const data = await db.$transaction(async tx => {
        const ids = await checkPermissions(tx, permissionIds);
        const role = await tx.instituteRole.create({
          data: {
            ...input,
            instituteId,
            permissions: {
              create: ids.map(permissionId => ({ permissionId }))
            }
          },
          include: { permissions: true }
        });
        await audit(tx, req, "ROLE_CREATED", "InstituteRole", role.id);
        return role;
      });

      res.status(201).json({ data });
    })
  );

  router.patch("/roles/:id",
    requirePermission(db, "roles.update"),
    wrap(async (req, res) => {
      const { permissionIds, ...input } = parse(roleSchema, req.body);
      const instituteId = req.tenant.instituteId;
      const roleId = parse(id, req.params.id);

      const data = await db.$transaction(async tx => {
        const existing = await tx.instituteRole.findFirst({
          where: { id: roleId, instituteId, isSystem: false }
        });
        if (!existing) notFound("Editable role not found");

        const ids = await checkPermissions(tx, permissionIds);

        const role = await tx.instituteRole.update({
          where: { id_instituteId: { id: roleId, instituteId } },
          data: {
            ...input,
            permissions: {
              deleteMany: {},
              create: ids.map(permissionId => ({ permissionId }))
            }
          },
          include: { permissions: true }
        });

        await audit(tx, req, "ROLE_UPDATED", "InstituteRole", roleId);
        return role;
      });

      res.json({ data });
    })
  );

  router.delete("/roles/:id",
    requirePermission(db, "roles.delete"),
    wrap(async (req, res) => {
      const instituteId = req.tenant.instituteId;
      const roleId = parse(id, req.params.id);

      await db.$transaction(async tx => {
        const result = await tx.instituteRole.updateMany({
          where: { id: roleId, instituteId, isSystem: false },
          data: { active: false }
        });
        if (!result.count) notFound("Editable role not found");
        await audit(tx, req, "ROLE_DEACTIVATED", "InstituteRole", roleId);
      });

      res.json({ message: "Role deactivated" });
    })
  );

  router.get("/employees",
    requirePermission(db, "employees.view"),
    wrap(async (req, res) => {
      const items = await db.employee.findMany({
        where: { instituteId: req.tenant.instituteId },
        include: employeeInclude,
        orderBy: { createdAt: "desc" }
      });
      res.json({ items });
    })
  );

  router.post("/employees",
    requirePermission(db, "employees.create"),
    wrap(async (req, res) => {
      const input = parse(employeeSchema, req.body);
      const instituteId = req.tenant.instituteId;
      const email = normalizeEmail(input.email);

      // An employee is provisioned without a usable password.
      const passwordHash = await hashPassword(generateToken());

      const data = await db.$transaction(async tx => {
        await checkBranch(tx, instituteId, input.branchId);
        const roles = await checkRoles(tx, instituteId, input.roleIds);

        const existing = await tx.user.findUnique({ where: { email } });
        if (existing) {
          throw new HttpError(409, "ACCOUNT_EXISTS",
            "Existing account requires a verified membership invitation");
        }

        const user = await tx.user.create({
          data: {
            email,
            fullName: input.fullName,
            passwordHash,
            status: "PENDING",
            platformRole: "USER"
          }
        });

        const membership = await tx.tenantMembership.create({
          data: {
            userId: user.id,
            instituteId,
            role: "EMPLOYEE",
            status: "PENDING"
          }
        });

        if (roles.length) {
          await tx.membershipRole.createMany({
            data: roles.map(roleId => ({
              instituteId,
              membershipId: membership.id,
              roleId
            }))
          });
        }

        const employee = await tx.employee.create({
          data: {
            instituteId,
            membershipId: membership.id,
            employeeCode: input.employeeCode,
            department: input.department,
            designation: input.designation,
            phone: input.phone,
            branchId: input.branchId,
            joiningDate: new Date(input.joiningDate)
          },
          include: employeeInclude
        });

        await audit(tx, req, "EMPLOYEE_CREATED", "Employee", employee.id);
        return employee;
      });

      res.status(201).json({ data });
    })
  );

  router.patch("/employees/:id",
    requirePermission(db, "employees.update"),
    wrap(async (req, res) => {
      const input = parse(employeeUpdateSchema, req.body);
      const employeeId = parse(id, req.params.id);
      const instituteId = req.tenant.instituteId;

      const data = await db.$transaction(async tx => {
        const employee = await tx.employee.findFirst({
          where: { id: employeeId, instituteId, active: true }
        });
        if (!employee) notFound("Active employee not found");

        const { roleIds, joiningDate, ...fields } = input;
        await checkBranch(tx, instituteId, fields.branchId);

        if (roleIds !== undefined) {
          const roles = await checkRoles(tx, instituteId, roleIds);
          await tx.membershipRole.deleteMany({
            where: {
              instituteId,
              membershipId: employee.membershipId
            }
          });
          if (roles.length) {
            await tx.membershipRole.createMany({
              data: roles.map(roleId => ({
                instituteId,
                membershipId: employee.membershipId,
                roleId
              }))
            });
          }
        }

        const result = await tx.employee.update({
          where: { id: employeeId, instituteId },
          data: {
            ...fields,
            ...(joiningDate ? { joiningDate: new Date(joiningDate) } : {})
          },
          include: employeeInclude
        });

        await audit(tx, req, "EMPLOYEE_UPDATED", "Employee", employeeId);
        return result;
      });

      res.json({ data });
    })
  );

  router.delete("/employees/:id",
    requirePermission(db, "employees.delete"),
    wrap(async (req, res) => {
      const instituteId = req.tenant.instituteId;
      const employeeId = parse(id, req.params.id);

      await db.$transaction(async tx => {
        const employee = await tx.employee.findFirst({
          where: { id: employeeId, instituteId }
        });
        if (!employee) notFound("Employee not found");

        await tx.employee.update({
          where: { id: employeeId, instituteId },
          data: { active: false }
        });

        await tx.tenantMembership.update({
          where: {
            id_instituteId: {
              id: employee.membershipId,
              instituteId
            }
          },
          data: { status: "SUSPENDED" }
        });

        await audit(tx, req, "EMPLOYEE_DEACTIVATED", "Employee", employeeId);
      });

      res.json({ message: "Employee deactivated" });
    })
  );

  router.use((error, req, res, next) => {
    if (error.code === "P2034") {
      return next(new HttpError(409, "CONFLICT", "Concurrent update. Refresh and retry."));
    }
    if (error.code === "P2002") {
      return next(new HttpError(409, "DUPLICATE_RECORD",
        "A record with these unique values already exists"));
    }
    if (error.code === "P2025") {
      return next(new HttpError(404, "NOT_FOUND", "Record not found"));
    }
    next(error);
  });

  return router;
}
