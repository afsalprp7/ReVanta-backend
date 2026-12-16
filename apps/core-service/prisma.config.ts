import { defineConfig } from "prisma/config";

// Prisma 7 does not load .env files itself: run prisma through the npm scripts
// (they use dotenv-cli with .env.development).
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Not env("DATABASE_URL"): that throws when unset, and `prisma generate`
    // (run on npm install / in CI) needs no database.
    url: process.env.DATABASE_URL ?? "",
  },
});
