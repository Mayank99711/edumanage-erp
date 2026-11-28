import {
  randomBytes,
  scrypt,
  timingSafeEqual,
  createHash
} from "node:crypto";

import { promisify } from "node:util";

const deriveKey = promisify(scrypt);

const OPTIONS = {
  N: 131072,
  r: 8,
  p: 1,
  maxmem: 192 * 1024 * 1024
};

export async function hashPassword(password) {
  if (
    typeof password !== "string" ||
    password.length < 12 ||
    password.length > 128
  ) {
    throw new Error("Password must contain 12 to 128 characters.");
  }

  const salt = randomBytes(16).toString("hex");

  const key = await deriveKey(
    password,
    salt,
    64,
    OPTIONS
  );

  return `scrypt$${salt}$${key.toString("hex")}`;
}

export async function verifyPassword(password, storedHash) {
  if (
    typeof password !== "string" ||
    password.length > 128 ||
    typeof storedHash !== "string"
  ) {
    return false;
  }

  const parts = storedHash.split("$");

  if (parts.length !== 3) {
    return false;
  }

  const [algorithm, salt, hash] = parts;

  if (
    algorithm !== "scrypt" ||
    !/^[a-f0-9]{32}$/.test(salt) ||
    !/^[a-f0-9]{128}$/.test(hash)
  ) {
    return false;
  }

  const storedKey = Buffer.from(hash, "hex");

  const derivedKey = await deriveKey(
    password,
    salt,
    64,
    OPTIONS
  );

  return timingSafeEqual(storedKey, derivedKey);
}

export function generateToken() {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token) {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

export function normalizeEmail(email) {
  return email.trim().toLowerCase();
}
