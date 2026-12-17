import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  SERVICE_NAME: z.string().default("core-service"),
  // How many proxies sit in front of the server (Render = 1). 0 on your own computer:
  // then the X-Forwarded-For header is ignored, so nobody can fake their IP address.
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  APP_URL: z.url(),
  API_URL: z.url(),
  CORS_ORIGINS: z
    .string()
    .min(1)
    .transform((v) => v.split(",").map((o) => o.trim()).filter(Boolean)),
  DATABASE_URL: z.string().startsWith("postgresql://"),

  // Auth: long random strings, different per environment, never committed.
  JWT_ACCESS_SECRET: z.string().min(32, "must be at least 32 characters"),
  OTP_SECRET: z.string().min(32, "must be at least 32 characters"),

  // Email (Gmail SMTP). Empty in development = login codes are only printed in the terminal.
  SMTP_HOST: z.string().default("smtp.gmail.com"),
  SMTP_PORT: z.coerce.number().int().positive().default(465),
  SMTP_USER: z.string().default(""),
  SMTP_PASS: z.string().default(""),
  MAIL_FROM: z.string().default(""),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // Logger may not be usable yet; fail loudly and early.
  console.error("❌ Invalid environment variables:");
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = parsed.data;

// In production we must be able to send login codes by email.
const emailIsMissing = !env.SMTP_USER || !env.SMTP_PASS || !env.MAIL_FROM;
if (env.NODE_ENV === "production" && emailIsMissing) {
  console.error("❌ SMTP_USER, SMTP_PASS and MAIL_FROM are required in production.");
  process.exit(1);
}
export const isProduction = env.NODE_ENV === "production";
export type Env = typeof env;
