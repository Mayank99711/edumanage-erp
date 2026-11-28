import { z } from "zod";
import { HttpError } from "../../shared/errors.js";
import {
  generateToken,
  hashToken,
  hashPassword
} from "./crypto.js";

const activationSchema = z.object({
  token: z.string().min(32).max(256),
  password: z.string().min(12).max(128)
    .regex(/[A-Z]/, "Uppercase letter required")
    .regex(/[a-z]/, "Lowercase letter required")
    .regex(/[0-9]/, "Number required")
    .regex(/[^A-Za-z0-9]/, "Special character required")
}).strict();

export async function issueActivationToken(db, userId) {
  const token = generateToken();
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  await db.$transaction(async tx => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        status: true,
        platformRole: true
      }
    });

    if (!user || user.status !== "PENDING" ||
        user.platformRole !== "USER") {
      throw new HttpError(
        409,
        "ACCOUNT_NOT_ELIGIBLE",
        "Account is not eligible for activation"
      );
    }

    await tx.userActionToken.updateMany({
      where: {
        userId,
        type: "ACTIVATE_ACCOUNT",
        usedAt: null
      },
      data: { usedAt: new Date() }
    });

    await tx.userActionToken.create({
      data: {
        userId,
        type: "ACTIVATE_ACCOUNT",
        tokenHash,
        expiresAt
      }
    });
  }, { isolationLevel: "Serializable" });

  // Internal delivery service only.
  // Never expose this token in admin API responses or logs.
  return { token, expiresAt };
}

export function activateAccount(db) {
  return async (req, res, next) => {
    try {
      const parsed = activationSchema.safeParse(req.body);

      if (!parsed.success) {
        throw new HttpError(
          400,
          "VALIDATION_ERROR",
          parsed.error.issues.map(i => i.message).join("; ")
        );
      }

      const { token, password } = parsed.data;
      const tokenHash = hashToken(token);

      const invalidToken = () => new HttpError(
        400,
        "INVALID_ACTIVATION_TOKEN",
        "Activation token is invalid or expired"
      );

      const candidate = await db.userActionToken.findFirst({
        where: {
          tokenHash,
          type: "ACTIVATE_ACCOUNT",
          usedAt: null,
          expiresAt: { gt: new Date() }
        },
        select: { id: true }
      });

      if (!candidate) {
        throw invalidToken();
      }

      const passwordHash = await hashPassword(password);

      await db.$transaction(async tx => {
        const now = new Date();

        const record = await tx.userActionToken.findFirst({
          where: {
            tokenHash,
            type: "ACTIVATE_ACCOUNT",
            usedAt: null,
            expiresAt: { gt: now }
          }
        });

        if (!record) {
          throw invalidToken();
        }

        const user = await tx.user.findUnique({
          where: { id: record.userId },
          select: {
            id: true,
            status: true,
            platformRole: true
          }
        });

        if (!user || user.status !== "PENDING" ||
            user.platformRole !== "USER") {
          throw invalidToken();
        }

        const consumed = await tx.userActionToken.updateMany({
          where: {
            id: record.id,
            usedAt: null,
            expiresAt: { gt: now }
          },
          data: { usedAt: now }
        });

        if (consumed.count !== 1) {
          throw invalidToken();
        }

        const updated = await tx.user.updateMany({
          where: {
            id: user.id,
            status: "PENDING",
            platformRole: "USER"
          },
          data: {
            passwordHash,
            status: "ACTIVE",
            emailVerifiedAt: now
          }
        });

        if (updated.count !== 1) {
          throw invalidToken();
        }

        await tx.userActionToken.updateMany({
          where: {
            userId: user.id,
            type: "ACTIVATE_ACCOUNT",
            usedAt: null
          },
          data: { usedAt: now }
        });

        await tx.auditLog.create({
          data: {
            actorId: user.id,
            action: "ACCOUNT_ACTIVATED",
            entityType: "User",
            entityId: user.id,
            requestId: req.id
          }
        });

      }, {
        isolationLevel: "Serializable",
        timeout: 15000
      });

      res.json({
        message: "Account activated successfully."
      });

    } catch (error) {
      if (error.code === "P2034") {
        return next(new HttpError(
          409,
          "ACTIVATION_CONFLICT",
          "Activation request changed. Please try again."
        ));
      }

      next(error);
    }
  };
}
