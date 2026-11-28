import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { z } from "zod";

import {
  hashPassword,
  normalizeEmail
} from "../src/modules/access/crypto.js";

const db = new PrismaClient();

async function main() {
  const input = z.object({
    email: z.string().trim().email().max(254),
    fullName: z.string().trim().min(2).max(100),
    password: z.string().min(12).max(128)
  }).parse({
    email: process.env.BOOTSTRAP_ADMIN_EMAIL,
    fullName: process.env.BOOTSTRAP_ADMIN_NAME,
    password: process.env.BOOTSTRAP_ADMIN_PASSWORD
  });

  const email = normalizeEmail(input.email);

  const existingAdmin = await db.user.findFirst({
    where: { platformRole: "SUPER_ADMIN" }
  });

  if (existingAdmin) {
    throw new Error("Super Admin already exists.");
  }

  const existingUser = await db.user.findUnique({
    where: { email }
  });

  if (existingUser) {
    throw new Error("Email is already registered.");
  }

  const passwordHash = await hashPassword(input.password);

  const admin = await db.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email,
        fullName: input.fullName,
        passwordHash,
        status: "ACTIVE",
        platformRole: "SUPER_ADMIN"
      }
    });

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "SUPER_ADMIN_PROVISIONED",
        entityType: "User",
        entityId: user.id
      }
    });

    return user;
  });

  console.log("Super Admin created:", admin.email);
}

main()
  .catch(() => {
    console.error("Super Admin provisioning failed.");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
