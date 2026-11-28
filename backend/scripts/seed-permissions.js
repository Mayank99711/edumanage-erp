import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PERMISSIONS } from "../src/modules/access/permission-catalogue.js";

const prisma = new PrismaClient();

async function main() {
  await prisma.$transaction(
    PERMISSIONS.map((permission) =>
      prisma.permission.upsert({
        where: {
          code: permission.code,
        },
        update: {
          description: permission.description,
        },
        create: permission,
      }),
    ),
  );

  console.log(`Successfully configured ${PERMISSIONS.length} permissions.`);
}

main()
  .catch((error) => {
    console.error("Permission configuration failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
