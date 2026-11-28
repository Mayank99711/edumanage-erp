import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";

import { HttpError } from "../../shared/errors.js";

import {
  hashPassword,
  verifyPassword,
  generateToken,
  hashToken,
  normalizeEmail
} from "./crypto.js";

import {
  requireAuth,
  SESSION_COOKIE
} from "./authorization.js";

const SESSION_DURATION = 8 * 60 * 60 * 1000;

const publicUser = {
  id: true,
  email: true,
  fullName: true,
  status: true,
  platformRole: true,
  emailVerifiedAt: true
};

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128)
}).strict();

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(12).max(128)
}).strict();

const wrap = (handler) => (req, res, next) =>
  Promise.resolve()
    .then(() => handler(req, res))
    .catch(next);

function validate(schema, body) {
  const result = schema.safeParse(body);

  if (!result.success) {
    throw new HttpError(
      400,
      "VALIDATION_ERROR",
      "Invalid request data"
    );
  }

  return result.data;
}

export function accessRoutes(db, origin) {
  const router = Router();

  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/"
  };

  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false
  });

  router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");

    if (
      !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
      req.get("origin") !== origin
    ) {
      return next(new HttpError(
        403,
        "INVALID_ORIGIN",
        "Request origin is not allowed"
      ));
    }

    next();
  });

  router.post("/register", limiter, wrap(async (req, res) => {
    const input = validate(registerSchema, req.body);
    const email = normalizeEmail(input.email);
    const passwordHash = await hashPassword(input.password);

    try {
      await db.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            email,
            fullName: input.fullName,
            passwordHash,
            status: "PENDING",
            platformRole: "USER"
          }
        });

        await tx.auditLog.create({
          data: {
            actorId: user.id,
            action: "USER_REGISTERED",
            entityType: "User",
            entityId: user.id,
            requestId: req.id
          }
        });
      });
    } catch (error) {
      if (error.code !== "P2002") {
        throw error;
      }
    }

    res.status(202).json({
      message: "Registration request received. Account activation is required."
    });
  }));

  router.post("/login", limiter, wrap(async (req, res) => {
    const input = validate(loginSchema, req.body);
    const email = normalizeEmail(input.email);

    const user = await db.user.findUnique({
      where: { email }
    });

    const dummyHash = `scrypt$${"0".repeat(32)}$${"0".repeat(128)}`;

    const validPassword = await verifyPassword(
      input.password,
      user?.passwordHash || dummyHash
    );

    if (!user || !validPassword || user.status !== "ACTIVE") {
      throw new HttpError(
        401,
        "INVALID_CREDENTIALS",
        "Invalid credentials or unavailable account"
      );
    }

    const token = generateToken();
    const expiresAt = new Date(Date.now() + SESSION_DURATION);

    const safeUser = await db.$transaction(async (tx) => {
      await tx.authSession.create({
        data: {
          userId: user.id,
          tokenHash: hashToken(token),
          expiresAt
        }
      });

      const updatedUser = await tx.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
        select: publicUser
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "LOGIN_SUCCESS",
          requestId: req.id
        }
      });

      return updatedUser;
    });

    res.cookie(SESSION_COOKIE, token, {
      ...cookieOptions,
      maxAge: SESSION_DURATION
    });

    res.json({ user: safeUser });
  }));

  router.get("/me", requireAuth(db), wrap(async (req, res) => {
    const memberships = await db.tenantMembership.findMany({
      where: {
        userId: req.user.id,
        status: "ACTIVE"
      },
      select: {
        id: true,
        instituteId: true,
        role: true,
        status: true,
        institute: {
          select: {
            id: true,
            name: true,
            slug: true,
            type: { select: { slug: true, hierarchyTemplates: { orderBy: { version: "desc" }, take: 1, select: { definition: true } } } },
            academicHierarchy: { select: { id: true, template: { select: { definition: true } } } }
          }
        }
      }
    });

    res.json({
      user: req.user,
      memberships
    });
  }));

  router.post("/logout", requireAuth(db), wrap(async (req, res) => {
    await db.$transaction(async (tx) => {
      await tx.authSession.update({
        where: { id: req.sessionId },
        data: { revokedAt: new Date() }
      });

      await tx.auditLog.create({
        data: {
          actorId: req.user.id,
          action: "LOGOUT",
          requestId: req.id
        }
      });
    });

    res.clearCookie(SESSION_COOKIE, cookieOptions);
    res.json({ message: "Logged out successfully" });
  }));

  return router;
}
