import test from "node:test";
import assert from "node:assert/strict";

import {
  readEmailConfig,
  createEmailService
} from "../src/shared/email/service.js";

const valid = {
  SMTP_ENABLED: "true",
  SMTP_HOST: "smtp.example.test",
  SMTP_PORT: "587",
  SMTP_SECURE: "false",
  SMTP_USER: "test@example.test",
  SMTP_PASSWORD: "test-only-password",
  SMTP_FROM: "test@example.test",
  APP_PUBLIC_URL: "https://erp.example.test",
  NODE_ENV: "production"
};

test("Email disabled by default", () => {
  assert.equal(
    readEmailConfig({}).enabled,
    false
  );
});

test("Disabled email cannot send activation links", async () => {
  const service = createEmailService({});

  await assert.rejects(
    service.sendActivation({}),
    /not configured/
  );
});

test("Valid SMTP configuration is accepted", () => {
  const config = readEmailConfig(valid);

  assert.equal(config.enabled, true);
  assert.equal(config.port, 587);
});

test("Missing SMTP password is rejected", () => {
  assert.throws(
    () => readEmailConfig({
      ...valid,
      SMTP_PASSWORD: ""
    }),
    /SMTP_PASSWORD/
  );
});

test("Invalid SMTP port is rejected", () => {
  assert.throws(
    () => readEmailConfig({
      ...valid,
      SMTP_PORT: "99999"
    }),
    /Invalid SMTP_PORT/
  );
});

test("Production HTTP activation URL is rejected", () => {
  assert.throws(
    () => readEmailConfig({
      ...valid,
      APP_PUBLIC_URL: "http://erp.example.test"
    }),
    /HTTPS/
  );
});

test("Invalid TLS configuration is rejected", () => {
  assert.throws(
    () => readEmailConfig({
      ...valid,
      SMTP_SECURE: "invalid"
    }),
    /SMTP_SECURE/
  );
});

test("Application URL cannot contain credentials", () => {
  assert.throws(
    () => readEmailConfig({
      ...valid,
      APP_PUBLIC_URL: "https://user:password@erp.example.test"
    }),
    /unsupported/
  );
});
