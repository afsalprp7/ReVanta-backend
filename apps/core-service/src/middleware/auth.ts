import type { RequestHandler } from "express";
import { COOKIES, type UserRole } from "@revanta/constants";
import { AppError, ERROR_CODES } from "@revanta/errors";
import { verifyAccessToken } from "../modules/auth/token.service";

/**
 * Requires a valid access cookie and puts the user on req.user.
 * No DB call: the JWT is trusted for its 15 minutes, so suspensions and role changes
 * take effect at the next refresh at the latest.
 */
export const authenticate: RequestHandler = (req, _res, next) => {
  const token: unknown = req.cookies?.[COOKIES.ACCESS];
  if (typeof token !== "string" || !token) {
    return next(new AppError(ERROR_CODES.UNAUTHORIZED));
  }
  req.user = verifyAccessToken(token);
  next();
};

/** Allows the request if the user has at least one of the given roles. Use after authenticate. */
export const requireRole =
  (...roles: UserRole[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) return next(new AppError(ERROR_CODES.UNAUTHORIZED));
    if (!req.user.roles.some((r) => roles.includes(r))) {
      return next(new AppError(ERROR_CODES.FORBIDDEN));
    }
    next();
  };
