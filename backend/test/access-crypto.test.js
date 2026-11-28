import test from "node:test";
import assert from "node:assert/strict";

import {
  hashPassword,
  verifyPassword,
  generateToken,
  hashToken,
  normalizeEmail
} from "../src/modules/access/crypto.js";

test("password hashing and verification", async () => {
  const password = "TestPassword@2026";
  const hash = await hashPassword(password);

  assert.notEqual(hash, password);
  assert.equal(await verifyPassword(password, hash), true);
  assert.equal(await verifyPassword("WrongPassword", hash), false);
});

test("weak password is rejected", async () => {
  await assert.rejects(() => hashPassword("123"));
});

test("invalid password hash is rejected", async () => {
  assert.equal(
    await verifyPassword("TestPassword@2026", "invalid"),
    false
  );
});

test("session tokens are unique and hashed", () => {
  const first = generateToken();
  const second = generateToken();

  assert.notEqual(first, second);
  assert.notEqual(hashToken(first), first);
  assert.equal(hashToken(first).length, 64);
});

test("email normalization", () => {
  assert.equal(
    normalizeEmail(" USER@Example.COM "),
    "user@example.com"
  );
});
