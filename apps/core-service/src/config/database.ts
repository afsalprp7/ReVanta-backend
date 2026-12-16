import { PrismaPg } from "@prisma/adapter-pg";
import { logger } from "@revanta/logger";
import { PrismaClient } from "../generated/prisma/client";
import { env, isProduction } from "./env";

// Prisma 7 talks to Postgres through a driver adapter (node-postgres here).
const adapter = new PrismaPg({ connectionString: env.DATABASE_URL });

export const prisma = new PrismaClient({
  adapter,
  log: isProduction ? ["error"] : ["warn", "error"],
});

export const connectDatabase = async (): Promise<void> => {
  await prisma.$connect();
  await prisma.$queryRaw`SELECT 1`;
  logger.info("Connected to PostgreSQL");
};

export const disconnectDatabase = async (): Promise<void> => {
  await prisma.$disconnect();
};

/** Cheap liveness check for /health. */
export const isDatabaseUp = async (): Promise<boolean> => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
};
