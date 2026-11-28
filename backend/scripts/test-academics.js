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

  const academic = `${root}/academics`;

  const create = async (resource, body) =>
    (await request("POST", `${academic}/${resource}`, body, 201)).data;

  const list = resource =>
    request("GET", `${academic}/${resource}`, undefined, 200);

  const update = (resource, id, body) =>
    request("PATCH", `${academic}/${resource}/${id}`, body, 200);

  const deactivate = (resource, id) =>
    request("DELETE", `${academic}/${resource}/${id}`, undefined, 200);

  await request(
    "GET",
    `/institutes/${otherInstitute.id}/academics/classes`,
    undefined, 403
  );

  const operationalCategory = await create("categories", {
    name: "Science",
    code: "SCI",
    type: "COURSE"
  });

  const child = await create("categories", {
    name: "Physics",
    code: "PHY",
    type: "COURSE",
    parentId: operationalCategory.id
  });

  await list("categories");

  await request("DELETE",
    `${academic}/categories/${operationalCategory.id}`,
    undefined, 409);

  const session = await create("academic-sessions", {
    name: "Academic Year 2027",
    code: "AY2027",
    startDate: "2027-01-01T00:00:00.000Z",
    endDate: "2027-12-31T00:00:00.000Z"
  });

  await list("academic-sessions");

  await request("POST", `${academic}/academic-sessions`, {
    name: "Invalid Session",
    code: "INVALID",
    startDate: "2027-12-31T00:00:00.000Z",
    endDate: "2027-01-01T00:00:00.000Z"
  }, 400);

  const cls = await create("classes", {
    name: "Class 10",
    code: "CLASS10",
    sessionId: session.id
  });

  await list("classes");

  await request("POST", `${academic}/classes`, {
    name: "Duplicate Class",
    code: "CLASS10",
    sessionId: session.id
  }, 409);

  const section = await create("sections", {
    name: "Section A",
    code: "A",
    classId: cls.id,
    capacity: 40
  });

  await list("sections");
  await update("sections", section.id, { capacity: 45 });

  const subject = await create("subjects", {
    name: "Mathematics",
    code: "MATH"
  });

  await list("subjects");

  await request("PUT",
    `${academic}/classes/${cls.id}/subjects`,
    { subjectIds: [subject.id] }, 200);

  const assigned = await request("GET",
    `${academic}/classes/${cls.id}/subjects`,
    undefined, 200);

  assert.equal(assigned.items.length, 1);
  assert.equal(assigned.items[0].subject.id, subject.id);

  const course = await create("courses", {
    name: "Entrance Preparation",
    code: "ENTRANCE",
    durationDays: 180
  });

  await list("courses");

  await request("PUT",
    `${academic}/courses/${course.id}/subjects`,
    { subjectIds: [subject.id] }, 200);

  await request("GET",
    `${academic}/courses/${course.id}/subjects`,
    undefined, 200);

  const batch = await create("batches", {
    name: "Morning Batch",
    code: "MORNING",
    courseId: course.id,
    sessionId: session.id,
    capacity: 50,
    startDate: "2027-02-01T00:00:00.000Z",
    endDate: "2027-08-01T00:00:00.000Z"
  });

  await list("batches");

  await request("POST", `${academic}/batches`, {
    name: "Invalid Batch",
    code: "INVALID",
    courseId: course.id,
    sessionId: session.id,
    startDate: "2026-01-01T00:00:00.000Z",
    endDate: "2027-08-01T00:00:00.000Z"
  }, 400);

  await request("POST",
    `${academic}/academic-sessions/${session.id}/close`,
    undefined, 409);

  await request("DELETE",
    `${academic}/subjects/${subject.id}`,
    undefined, 409);

  await request("PUT",
    `${academic}/classes/${cls.id}/subjects`,
    { subjectIds: [] }, 200);

  await request("PUT",
    `${academic}/courses/${course.id}/subjects`,
    { subjectIds: [] }, 200);

  await deactivate("batches", batch.id);
  await deactivate("sections", section.id);
  await deactivate("classes", cls.id);
  await deactivate("courses", course.id);
  await deactivate("subjects", subject.id);
  await deactivate("categories", child.id);
  await deactivate("categories", operationalCategory.id);

  await request("POST",
    `${academic}/academic-sessions/${session.id}/close`,
    undefined, 200);

  console.log("ACADEMIC INTEGRATION CHECKS PASSED");

  console.log(`\nINTEGRATION CHECKS PASSED: ${passed}`);
} finally {
  if (server) {
    await new Promise(resolve => server.close(resolve));
  }
  await db.$disconnect();
}
