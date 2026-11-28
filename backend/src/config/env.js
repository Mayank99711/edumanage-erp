import "dotenv/config";
import { z } from "zod";
import { readEmailConfig } from "../shared/email/service.js";

const booleanSetting = z.enum(["true", "false"]);

const schema = z.object({
  NODE_ENV: z.enum([
    "development",
    "test",
    "production"
  ]).default("development"),

  PORT: z.coerce.number()
    .int().min(1).max(65535).default(4000),

  DATABASE_URL: z.string().min(1),

  FRONTEND_ORIGIN: z.string()
    .url().default("http://localhost:5173"),

  APP_PUBLIC_URL: z.string()
    .url().default("http://localhost:5173"),

  SMTP_ENABLED: booleanSetting.default("false"),

  SMTP_HOST: z.string().default(""),

  SMTP_PORT: z.string().default("587"),

  SMTP_SECURE: booleanSetting.default("false"),

  SMTP_USER: z.string().default(""),

  SMTP_PASSWORD: z.string().default(""),

  SMTP_FROM: z.string().default("")
});

const result = schema.safeParse(process.env);

if (!result.success) {
  const fields = result.error.issues
    .map(issue => issue.path.join("."))
    .join(", ");

  throw new Error(
    `Invalid environment configuration: ${fields}`
  );
}

export const env = result.data;

const frontendOrigin = new URL(env.FRONTEND_ORIGIN);
const publicUrl = new URL(env.APP_PUBLIC_URL);

for (const url of [frontendOrigin, publicUrl]) {
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== "/"
  ) {
    throw new Error("Invalid application origin");
  }

  if (
    env.NODE_ENV === "production" &&
    url.protocol !== "https:"
  ) {
    throw new Error("Production requires HTTPS");
  }
}

env.FRONTEND_ORIGIN = frontendOrigin.origin;
env.APP_PUBLIC_URL = publicUrl.origin;

export const emailConfig = readEmailConfig(env);
