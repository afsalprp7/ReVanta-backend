import type { RequestHandler } from "express";
import { AppError, ERROR_CODES } from "@revanta/errors";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * CSRF defence in depth (on top of SameSite cookies): write requests that carry
 * an Origin header must come from an allowed origin.
 */
export const originCheck =
  (allowedOrigins: string[]): RequestHandler =>
  (req, _res, next) => {
    if (SAFE_METHODS.has(req.method)) return next();
    const origin = req.headers.origin;
    if (origin && !allowedOrigins.includes(origin)) {
      return next(new AppError(ERROR_CODES.FORBIDDEN, "Origin not allowed"));
    }
    next();
  };
