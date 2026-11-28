import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { createApp } from "../src/app.js";
import { hashPassword } from "../src/modules/access/crypto.js";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";

const url = new URL(process.env.DATABASE_URL);

if (
  url.hostname !== "localhost" ||
  url.pathname !== "/education_erp_dev_test"
) {
  throw new Error("Integration tests require the isolated local test database");
}

const db = new PrismaClient();
const origin = "http://localhost:5173";
const suffix = randomUUID().slice(0, 8);
const password = randomUUID() + "Aa1!";
let server;
let passed = 0;

try {
  const type = await db.instituteType.create({
    data: {
      name: `Test Type ${suffix}`,
      slug: `test-type-${suffix}`,
      active: true
    }
  });

  const category = await db.discoveryCategory.create({
    data: {
      name: `Test Category ${suffix}`,
      slug: `test-category-${suffix}`,
      typeId: type.id,
      active: true
    }
  });

  const makeInstitute = label => db.institute.create({
    data: {
      name: `Integration ${label} ${suffix}`,
      slug: `integration-${label}-${suffix}`,
      typeId: type.id,
      categoryId: category.id,
      location: "Noida, Uttar Pradesh",
      description: "Integration test institution",
      approved: true,
      published: false
    }
  });

  const institute = await makeInstitute("a");
  const otherInstitute = await makeInstitute("b");

  const email = `integration-${suffix}@example.test`;

  const user = await db.user.create({
    data: {
      email,
      fullName: "Integration Admin",
      passwordHash: await hashPassword(password),
      status: "ACTIVE",
      platformRole: "USER"
    }
  });

  await db.tenantMembership.create({
    data: {
      userId: user.id,
      instituteId: institute.id,
      role: "INSTITUTE_ADMIN",
      status: "ACTIVE"
    }
  });

  server = createApp({ db, origin }).listen(0, "127.0.0.1");

  await new Promise(resolve => {
    if (server.listening) resolve();
    else server.once("listening", resolve);
  });

  const base = `http://127.0.0.1:${server.address().port}/api/v1`;
  let cookie = "";

  async function request(method, path, body, expected) {
    const response = await fetch(base + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        Origin: origin,
        ...(cookie ? { Cookie: cookie } : {})
      },
      ...(body !== undefined ? {
        body: JSON.stringify(body)
      } : {})
    });

    const data = await response.json();

    assert.equal(
      response.status,
      expected,
      `${method} ${path}: ${JSON.stringify(data)}`
    );

    if (path === "/auth/login") {
      cookie = response.headers.get("set-cookie").split(";")[0];
    }

    passed++;
    console.log(`PASS ${method} ${path} -> ${expected}`);

    return data;
  }

  const root = `/institutes/${institute.id}`;

  await request("GET", `${root}/branches`, undefined, 401);

  await request("POST", "/auth/login", {
    email,
    password
  }, 200);

  await request("GET", "/auth/me", undefined, 200);

  await request("GET", `${root}/admin/overview`, undefined, 200);

  const branch = (await request(
    "POST", `${root}/branches`, {
      name: "Main Branch",
      code: "MAIN"
    }, 201
  )).data;

  await request("GET", `${root}/branches`, undefined, 200);

  await request("POST", `${root}/branches`, {
    name: "Duplicate Branch",
    code: "MAIN"
  }, 409);

  await request("PATCH", `${root}/branches/${branch.id}`, {
    city: "Noida"
  }, 200);

  await request(
    "GET",
    `/institutes/${otherInstitute.id}/branches`,
    undefined,
    403
  );

  const permissions = (await request(
    "GET", `${root}/admin/permissions`, undefined, 200
  )).items;

  assert.ok(permissions.length > 0);

  const role = (await request(
    "POST", `${root}/admin/roles`, {
      name: "Teacher",
      code: "TEACHER",
      permissionIds: permissions
        .filter(p => p.code === "attendance.view")
        .map(p => p.id)
    }, 201
  )).data;

  await request("GET", `${root}/admin/roles`, undefined, 200);

  const employee = (await request(
    "POST", `${root}/admin/employees`, {
      fullName: "Integration Employee",
      email: `employee-${suffix}@example.test`,
      employeeCode: "EMP001",
      department: "Academics",
      designation: "Teacher",
      branchId: branch.id,
      joiningDate: new Date().toISOString(),
      roleIds: [role.id]
    }, 201
  )).data;

  assert.equal(employee.membership.status, "PENDING");

  await request(
    "GET", `${root}/admin/employees`, undefined, 200
  );

  await request(
    "PATCH", `${root}/admin/employees/${employee.id}`,
    { designation: "Senior Teacher" }, 200
  );

  await request(
    "DELETE", `${root}/admin/employees/${employee.id}`,
    undefined, 200
  );

  await request(
    "DELETE", `${root}/admin/roles/${role.id}`,
    undefined, 200
  );

  await request(
    "DELETE", `${root}/branches/${branch.id}`,
    undefined, 200
  );

  console.log(`\nINTEGRATION CHECKS PASSED: ${passed}`);
} finally {
  if (server) {
    await new Promise(resolve => server.close(resolve));
  }
  await db.$disconnect();
}
