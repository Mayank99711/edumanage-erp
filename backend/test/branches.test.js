import test from "node:test";
import assert from "node:assert/strict";

import {
  branchSchema,
  updateBranchSchema,
  branchQuerySchema,
} from "../src/modules/branches/validation.js";

import { branchService } from "../src/modules/branches/service.js";

test("Valid branch is accepted", () => {
  const result = branchSchema.safeParse({
    name: "Noida Branch",
    code: "noida-01",
  });

  assert.equal(result.success, true);
  assert.equal(result.data.code, "NOIDA-01");
});

test("Invalid branch name is rejected", () => {
  const result = branchSchema.safeParse({
    name: "",
    code: "N01",
  });

  assert.equal(result.success, false);
});

test("Invalid branch code is rejected", () => {
  const result = branchSchema.safeParse({
    name: "Noida Branch",
    code: "invalid code!",
  });

  assert.equal(result.success, false);
});

test("Client cannot inject instituteId", () => {
  const result = branchSchema.safeParse({
    name: "Noida Branch",
    code: "N01",
    instituteId: "another-institute",
  });

  assert.equal(result.success, false);
});

test("Empty update is rejected", () => {
  assert.equal(updateBranchSchema.safeParse({}).success, false);
});

test("Invalid pagination is rejected", () => {
  assert.equal(
    branchQuerySchema.safeParse({
      page: 0,
      limit: 1000,
    }).success,
    false,
  );
});

test("Branch lookup is restricted to current tenant", async () => {
  const db = {
    branch: {
      findUnique: async ({ where }) => {
        assert.deepEqual(where.id_instituteId, {
          id: "branch-1",
          instituteId: "institute-1",
        });

        return {
          id: "branch-1",
          instituteId: "institute-1",
        };
      },
    },
  };

  const result = await branchService(db).get("institute-1", "branch-1");

  assert.equal(result.instituteId, "institute-1");
});

test("Missing or cross-tenant branch is rejected", async () => {
  const db = {
    branch: {
      findUnique: async () => null,
    },
  };

  await assert.rejects(
    branchService(db).get("institute-1", "another-branch"),
    (error) => error.code === "BRANCH_NOT_FOUND",
  );
});

test("Branch deactivation is tenant scoped and audited", async () => {
  let audited = false;

  const db = {
    $transaction: async (callback) =>
      callback({
        branch: {
          update: async ({ where, data }) => {
            assert.equal(where.id_instituteId.instituteId, "institute-1");

            assert.equal(data.active, false);

            return {
              id: "branch-1",
              active: false,
            };
          },
        },

        auditLog: {
          create: async ({ data }) => {
            assert.equal(data.action, "BRANCH_DEACTIVATED");

            audited = true;
          },
        },
      }),
  };

  const result = await branchService(db).deactivate(
    {
      userId: "user-1",
      instituteId: "institute-1",
      requestId: "request-1",
    },
    "branch-1",
  );

  assert.equal(result.active, false);
  assert.equal(audited, true);
});
