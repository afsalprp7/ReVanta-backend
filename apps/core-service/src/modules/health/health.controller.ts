import type { RequestHandler } from "express";
import { sendSuccess } from "@revanta/response";

export const HealthController = {
  check: ((_req, res) => {
    sendSuccess(res, "OK", {
      status: "ok",
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  }) satisfies RequestHandler,
};
