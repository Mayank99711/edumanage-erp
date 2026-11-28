import { z } from "zod";
import { HttpError } from "../../../shared/errors.js";
import { requirePermission } from "../../access/permissions.js";
import { hashPassword } from "../../access/crypto.js";
import { generateToken } from "../../access/crypto.js";
import { id, guardianSchema, linkSchema, parse } from "../validation.js";
import { wrap, safeUser, guardianInclude, enrollment, audit } from "../route-helpers.js";

export function registerGuardianRoutes(router, db) {
  router.post("/:id/guardians",
    requirePermission(db, "parents.create"),
    requirePermission(db, "parents.link"),
    wrap(async (req, res) => {
      const enrollmentId = parse(id, req.params.id);
      const input = parse(guardianSchema, req.body);
      const instituteId = req.tenant.instituteId;

      const passwordHash = await hashPassword(generateToken());

      const data = await db.$transaction(async tx => {
        const current = await enrollment(
          tx, instituteId, enrollmentId
        );

        if (current.status !== "ACTIVE") {
          throw new HttpError(
            409, "ENROLLMENT_INACTIVE",
            "Active enrollment required"
          );
        }

        const existing = await tx.user.findUnique({
          where: { email: input.email },
          select: { id: true }
        });

        if (existing) {
          throw new HttpError(
            409, "ACCOUNT_EXISTS",
            "Existing account requires authorized guardian linking"
          );
        }

        const user = await tx.user.create({
          data: {
            email: input.email,
            fullName: input.fullName,
            passwordHash,
            status: "PENDING",
            platformRole: "USER"
          }
        });

        const guardian = await tx.guardianProfile.create({
          data: {
            userId: user.id,
            fullName: input.fullName,
            phone: input.phone,
            occupation: input.occupation
          }
        });

        await tx.tenantMembership.create({
          data: {
            instituteId,
            userId: user.id,
            role: "PARENT",
            status: "PENDING"
          }
        });

        if (input.primaryContact) {
          await tx.studentGuardian.updateMany({
            where: {
              instituteId,
              enrollmentId,
              active: true
            },
            data: { primaryContact: false }
          });
        }

        const link = await tx.studentGuardian.create({
          data: {
            instituteId,
            enrollmentId,
            guardianId: guardian.id,
            relationship: input.relationship,
            primaryContact: input.primaryContact
          },
          include: guardianInclude
        });

        await audit(
          tx, req,
          "GUARDIAN_CREATED_AND_LINKED",
          "StudentGuardian",
          link.id
        );

        return link;
      }, { isolationLevel: "Serializable" });

      res.status(201).json({ data });
    })
  );

  // Link an existing guardian from the same institution
  router.post("/:id/guardians/link",
    requirePermission(db, "parents.link"),
    wrap(async (req, res) => {
      const enrollmentId = parse(id, req.params.id);
      const input = parse(linkSchema, req.body);
      const instituteId = req.tenant.instituteId;

      const data = await db.$transaction(async tx => {
        const current = await enrollment(
          tx, instituteId, enrollmentId
        );

        if (current.status !== "ACTIVE") {
          throw new HttpError(
            409, "ENROLLMENT_INACTIVE",
            "Active enrollment required"
          );
        }

        const guardian = await tx.guardianProfile.findFirst({
          where: {
            id: input.guardianId,
            user: {
              memberships: {
                some: {
                  instituteId,
                  role: "PARENT",
                  status: { in: ["ACTIVE", "PENDING"] }
                }
              }
            }
          }
        });

        if (!guardian) {
          throw new HttpError(
            404, "NOT_FOUND", "Guardian unavailable"
          );
        }

        if (input.primaryContact) {
          await tx.studentGuardian.updateMany({
            where: {
              instituteId,
              enrollmentId,
              active: true
            },
            data: { primaryContact: false }
          });
        }

        const link = await tx.studentGuardian.create({
          data: {
            instituteId,
            enrollmentId,
            guardianId: guardian.id,
            relationship: input.relationship,
            primaryContact: input.primaryContact
          },
          include: guardianInclude
        });

        await audit(
          tx, req,
          "GUARDIAN_LINKED",
          "StudentGuardian",
          link.id
        );

        return link;
      }, { isolationLevel: "Serializable" });

      res.status(201).json({ data });
    })
  );

  // Activate verified parent membership
  router.post("/:id/guardians/:guardianId/activate-membership",
    requirePermission(db, "parents.update"),
    wrap(async (req, res) => {
      const enrollmentId = parse(id, req.params.id);
      const guardianId = parse(id, req.params.guardianId);
      const instituteId = req.tenant.instituteId;

      await db.$transaction(async tx => {
        const link = await tx.studentGuardian.findFirst({
          where: {
            instituteId,
            enrollmentId,
            guardianId,
            active: true,
            enrollment: { status: "ACTIVE" }
          },
          include: guardianInclude
        });

        if (!link) {
          throw new HttpError(
            404, "NOT_FOUND", "Guardian link unavailable"
          );
        }

        const user = link.guardian.user;

        if (user.status !== "ACTIVE" ||
            !user.emailVerifiedAt) {
          throw new HttpError(
            409, "ACTIVATION_NOT_ALLOWED",
            "Verified guardian account required"
          );
        }

        const updated = await tx.tenantMembership.updateMany({
          where: {
            instituteId,
            userId: user.id,
            role: "PARENT",
            status: "PENDING"
          },
          data: { status: "ACTIVE" }
        });

        if (updated.count !== 1) {
          throw new HttpError(
            409, "MEMBERSHIP_NOT_ELIGIBLE",
            "No eligible pending guardian membership"
          );
        }

        await audit(
          tx, req,
          "PARENT_MEMBERSHIP_ACTIVATED",
          "StudentGuardian",
          link.id
        );
      }, { isolationLevel: "Serializable" });

      res.json({ message: "Parent membership activated" });
    })
  );

  // Remove guardian access to a student
  router.delete("/:id/guardians/:guardianId",
    requirePermission(db, "parents.link"),
    wrap(async (req, res) => {
      const enrollmentId = parse(id, req.params.id);
      const guardianId = parse(id, req.params.guardianId);
      const instituteId = req.tenant.instituteId;

      await db.$transaction(async tx => {
        await enrollment(tx, instituteId, enrollmentId);

        const link = await tx.studentGuardian.findFirst({
          where: {
            instituteId,
            enrollmentId,
            guardianId,
            active: true
          },
          include: {
            guardian: true
          }
        });

        if (!link) {
          throw new HttpError(
            404, "NOT_FOUND", "Guardian link not found"
          );
        }

        await tx.studentGuardian.update({
          where: { id: link.id },
          data: {
            active: false,
            primaryContact: false
          }
        });

        const remaining = await tx.studentGuardian.count({
          where: {
            instituteId,
            guardianId,
            active: true,
            enrollment: { status: "ACTIVE" }
          }
        });

        if (remaining === 0) {
          await tx.tenantMembership.updateMany({
            where: {
              instituteId,
              userId: link.guardian.userId,
              role: "PARENT",
              status: { in: ["ACTIVE", "PENDING"] }
            },
            data: { status: "SUSPENDED" }
          });
        }

        await audit(
          tx, req,
          "GUARDIAN_UNLINKED",
          "StudentGuardian",
          link.id
        );

      }, { isolationLevel: "Serializable" });

      res.json({
        message: "Guardian access removed successfully"
      });
    })
  );

  // Search institution guardians
  router.get("/directory/guardians",
    requirePermission(db, "parents.view"),
    wrap(async (req, res) => {
      const query = parse(z.object({
        page: z.coerce.number().int().min(1).max(10000).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(20),
        search: z.string().trim().max(100).optional()
      }).strict(), req.query);

      const instituteId = req.tenant.instituteId;

      const where = {
        user: {
          memberships: {
            some: {
              instituteId,
              role: "PARENT",
              status: {
                in: ["ACTIVE", "PENDING", "SUSPENDED"]
              }
            }
          }
        },
        ...(query.search ? {
          OR: [
            {
              fullName: {
                contains: query.search,
                mode: "insensitive"
              }
            },
            {
              user: {
                email: {
                  contains: query.search,
                  mode: "insensitive"
                }
              }
            }
          ]
        } : {})
      };

      const [items, total] = await db.$transaction([
        db.guardianProfile.findMany({
          where,
          include: {
            user: { select: safeUser },
            students: { where: { instituteId }, select: { id: true, relationship: true, active: true,
              enrollment: { select: { id: true, student: { select: { fullName: true } } } } } }
          },
          orderBy: [
            { fullName: "asc" },
            { id: "asc" }
          ],
          skip: (query.page - 1) * query.limit,
          take: query.limit
        }),
        db.guardianProfile.count({ where })
      ]);

      res.json({
        items,
        meta: {
          total,
          page: query.page,
          limit: query.limit,
          totalPages: Math.ceil(total / query.limit)
        }
      });
    })
  );

  // Restore a previously removed guardian relationship
  router.post("/:id/guardians/:guardianId/restore",
    requirePermission(db, "parents.link"),
    wrap(async (req, res) => {
      const enrollmentId = parse(id, req.params.id);
      const guardianId = parse(id, req.params.guardianId);
      const instituteId = req.tenant.instituteId;

      const input = parse(z.object({
        remarks: z.string().trim().min(3).max(1000)
      }).strict(), req.body);

      await db.$transaction(async tx => {
        const current = await enrollment(
          tx, instituteId, enrollmentId
        );

        if (current.status !== "ACTIVE") {
          throw new HttpError(
            409, "ENROLLMENT_INACTIVE",
            "Active enrollment required"
          );
        }

        const link = await tx.studentGuardian.findFirst({
          where: {
            instituteId,
            enrollmentId,
            guardianId,
            active: false,
            guardian: {
              user: {
                memberships: {
                  some: {
                    instituteId,
                    role: "PARENT",
                    status: {
                      in: ["ACTIVE", "PENDING", "SUSPENDED"]
                    }
                  }
                }
              }
            }
          }
        });

        if (!link) {
          throw new HttpError(
            404, "NOT_FOUND",
            "Eligible guardian relationship not found"
          );
        }

        await tx.studentGuardian.update({
          where: { id: link.id },
          data: {
            active: true,
            primaryContact: false
          }
        });

        await audit(
          tx, req,
          "GUARDIAN_LINK_RESTORED",
          "StudentGuardian",
          link.id,
          { remarks: input.remarks }
        );

      }, { isolationLevel: "Serializable" });

      res.json({
        message: "Guardian relationship restored"
      });
    })
  );

  // Explicitly reauthorize a suspended student or parent
}
