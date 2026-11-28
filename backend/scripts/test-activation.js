import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import {
  hashPassword,
  hashToken
} from "../src/modules/access/crypto.js";
import {
  issueActivationToken
} from "../src/modules/access/activation.js";

const target = new URL(process.env.DATABASE_URL);

if (target.hostname !== "localhost" ||
    target.pathname !== "/education_erp_dev_test") {
  throw new Error("Isolated test database required");
}

const db = new PrismaClient();
const origin = "http://localhost:5173";
const suffix = randomUUID();
const password = "ActivationTest!" + suffix;
const createdUsers = [];
let server;
let passed = 0;

async function createUser() {
  const user = await db.user.create({
    data: {
      email: `activation-${randomUUID()}@example.test`,
      fullName: "Activation Test User",
      passwordHash: await hashPassword(password),
      status: "PENDING",
      platformRole: "USER"
    }
  });

  createdUsers.push(user.id);
  return user;
}

try {
  server = createApp({ db, origin }).listen(0, "127.0.0.1");

  await new Promise(resolve => {
    if (server.listening) resolve();
    else server.once("listening", resolve);
  });

  const base = `http://127.0.0.1:${server.address().port}/api/v1`;

  async function request(path, body, expected, requestOrigin = origin) {
    const response = await fetch(base + path, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: requestOrigin
      },
      body: JSON.stringify(body)
    });

    const data = await response.json();

    assert.equal(
      response.status,
      expected,
      `${path}: ${JSON.stringify(data)}`
    );

    passed++;
    console.log(`PASS ${path} -> ${expected}`);

    return data;
  }

  const user = await createUser();

  const first = await issueActivationToken(db, user.id);
  const second = await issueActivationToken(db, user.id);

  assert.notEqual(first.token, second.token);

  const stored = await db.userActionToken.findUnique({
    where: { tokenHash: hashToken(second.token) }
  });

  assert.ok(stored);
  assert.notEqual(stored.tokenHash, second.token);

  await request("/auth/activate", {
    token: first.token,
    password
  }, 400);

  await request("/auth/activate", {
    token: second.token,
    password: "weak"
  }, 400);

  await request("/auth/activate", {
    token: second.token,
    password
  }, 403, "https://untrusted.example");

  await request("/auth/activate", {
    token: second.token,
    password
  }, 200);

  const activeUser = await db.user.findUnique({
    where: { id: user.id }
  });

  assert.equal(activeUser.status, "ACTIVE");
  assert.ok(activeUser.emailVerifiedAt);

  await request("/auth/activate", {
    token: second.token,
    password
  }, 400);

  await request("/auth/login", {
    email: user.email,
    password
  }, 200);

  const expiredUser = await createUser();
  const expired = await issueActivationToken(db, expiredUser.id);

  await db.userActionToken.update({
    where: { tokenHash: hashToken(expired.token) },
    data: { expiresAt: new Date(Date.now() - 1000) }
  });

  await request("/auth/activate", {
    token: expired.token,
    password
  }, 400);

  const expiredRecord = await db.user.findUnique({
    where: { id: expiredUser.id }
  });

  assert.equal(expiredRecord.status, "PENDING");

  console.log(`ACTIVATION INTEGRATION CHECKS PASSED: ${passed}`);

} finally {
  if (server) {
    await new Promise(resolve => server.close(resolve));
  }

  await db.$disconnect();
}
