import test from "node:test";
import assert from "node:assert/strict";

import {
  requireTenantMembership,
  requireTenantRole,
} from "../src/modules/access/authorization.js";

import { requirePermission } from "../src/modules/access/permissions.js";

function execute(middleware, req) {
  return new Promise((resolve) => {
    middleware(req, {}, (error) => resolve(error));
  });
}

const request = () => ({
  user: { id: "user-1" },
  params: { instituteId: "institute-1" },
  tenant: {
    instituteId: "institute-1",
    membershipId: "membership-1",
    role: "TEACHER",
  },
});

function mockDb(role = "TEACHER", assignment = null) {
  return {
    tenantMembership: {
      findUnique: async () => ({
        id: "membership-1",
        instituteId: "institute-1",
        userId: "user-1",
        status: "ACTIVE",
        role,
      }),
      findFirst: async () => ({
        id: "membership-1",
        role,
      }),
    },
    employee: {findFirst: async () => ({id:"employee-1"})},
    permission: {
      findUnique: async () => ({ id: "permission-1" }),
    },
    membershipRole: {
      findFirst: async () => assignment,
    },
  };
}

test("Tenant membership exposes authenticated role", async () => {
  const req = request();

  const error = await execute(requireTenantMembership(mockDb()), req);

  assert.equal(error, undefined);
  assert.equal(req.tenant.role, "TEACHER");
  assert.equal(req.tenant.userId, "user-1");
});

test("Tenant access rejects missing membership", async () => {
  const db = {
    tenantMembership: {
      findUnique: async () => null,
    },
  };

  const error = await execute(requireTenantMembership(db), request());

  assert.equal(error.code, "TENANT_ACCESS_DENIED");
});

test("Tenant role allows authorized user", async () => {
  const error = await execute(requireTenantRole("TEACHER"), request());

  assert.equal(error, undefined);
});

test("Tenant role rejects unauthorized user", async () => {
  const error = await execute(requireTenantRole("INSTITUTE_ADMIN"), request());

  assert.equal(error.code, "INSUFFICIENT_PERMISSIONS");
});

test("Institute admin receives configured permission", async () => {
  const error = await execute(
    requirePermission(mockDb("INSTITUTE_ADMIN"), "employees.create"),
    request(),
  );

  assert.equal(error, undefined);
});

test("Employee without permission is denied", async () => {
  const error = await execute(
    requirePermission(mockDb(), "employees.create"),
    request(),
  );

  assert.equal(error.code, "INSUFFICIENT_PERMISSIONS");
});

test("Employee with assigned permission is allowed", async () => {
  const db = mockDb("TEACHER", {
    id: "assignment-1",
  });

  const error = await execute(
    requirePermission(db, "attendance.view"),
    request(),
  );

  assert.equal(error, undefined);
});

test("Permission lookup is restricted to current tenant", async () => {
  const db = mockDb();

  db.membershipRole.findFirst = async ({ where }) => {
    assert.equal(where.instituteId, "institute-1");
    assert.equal(where.role.instituteId, "institute-1");
    assert.equal(where.membershipId, "membership-1");
    assert.equal(where.role.active, true);

    return null;
  };

  const error = await execute(
    requirePermission(db, "employees.view"),
    request(),
  );

  assert.equal(error.code, "INSUFFICIENT_PERMISSIONS");
});

test("Inactive membership cannot receive permissions", async () => {
  const db = mockDb();

  db.tenantMembership.findFirst = async () => null;

  const error = await execute(
    requirePermission(db, "employees.view"),
    request(),
  );

  assert.equal(error.code, "TENANT_ACCESS_DENIED");
});

test("Unknown permission is denied", async () => {
  const db = mockDb("INSTITUTE_ADMIN");

  db.permission.findUnique = async () => null;

  const error = await execute(
    requirePermission(db, "unknown.action"),
    request(),
  );

  assert.equal(error.code, "UNKNOWN_PERMISSION");
});
