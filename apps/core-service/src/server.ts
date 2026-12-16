import { env } from "./config/env";
import { logger } from "@revanta/logger";
import app from "./app";
import { connectDatabase, disconnectDatabase } from "./config/database";
import { checkEmailConnection } from "./lib/mailer";

const startServer = async (): Promise<void> => {
  await connectDatabase();
  await checkEmailConnection();
  // Later: cron jobs.

  const server = app.listen(env.PORT, "0.0.0.0", () => {
    logger.info(`core-service listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = (signal: string) => {
    logger.info(`${signal} received, shutting down`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
};

process.on("unhandledRejection", (reason) => {
  logger.error({ err: reason }, "Unhandled promise rejection");
});

startServer().catch((error) => {
  logger.error({ err: error }, "Failed to start core-service");
  process.exit(1);
});
