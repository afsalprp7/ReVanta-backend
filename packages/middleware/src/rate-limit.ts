import rateLimit, { type Options } from "express-rate-limit";
import { sendError } from "@revanta/response";
import { ERROR_CODES } from "@revanta/errors";

/** In-memory rate limiter (single instance). Swap the store for Redis when scaling out. */
export const createRateLimiter = (options: Partial<Options> & Pick<Options, "windowMs" | "limit">) =>
  rateLimit({
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, res) => {
      const { code, statusCode, message } = ERROR_CODES.TOO_MANY_REQUESTS;
      sendError(res, message, statusCode, code);
    },
    ...options,
  });

/** Default limit for all public API routes. */
export const globalRateLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, limit: 300 });
