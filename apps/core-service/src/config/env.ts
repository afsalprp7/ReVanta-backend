import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  SERVICE_NAME: z.string().default("core-service"),
  APP_URL: z.url(),
  API_URL: z.url(),
  CORS_ORIGINS: z
    .string()
    .min(1)
    .transform((v) => v.split(",").map((o) => o.trim()).filter(Boolean)),
  DATABASE_URL: z.string().startsWith("postgresql://"),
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
export const isProduction = env.NODE_ENV === "production";
export type Env = typeof env;
