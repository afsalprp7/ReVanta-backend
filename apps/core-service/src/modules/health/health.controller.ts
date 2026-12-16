import type { RequestHandler } from "express";
import { sendError, sendSuccess } from "@revanta/response";
import { isDatabaseUp } from "../../config/database";

export const HealthController = {
  check: (async (_req, res) => {
    const database = (await isDatabaseUp()) ? "up" : "down";
    const body = {
      status: database === "up" ? "ok" : "degraded",
      database,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    };

    if (database === "down") {
      return sendError(res, "Database unavailable", 503, "SERVICE_UNAVAILABLE", body);
    }
    sendSuccess(res, "OK", body);
  }) satisfies RequestHandler,
};
