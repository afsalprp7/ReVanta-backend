import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { AppError, ERROR_CODES } from "@revanta/errors";

interface ValidationSchemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

/**
 * Validates and replaces req.body / req.params with the parsed values.
 * Express 5 makes req.query a getter, so the parsed query is stored on res.locals.query.
 */
export const validate =
  (schemas: ValidationSchemas): RequestHandler =>
  (req, res, next) => {
    const issues: unknown[] = [];

    for (const key of ["body", "query", "params"] as const) {
      const schema = schemas[key];
      if (!schema) continue;
      const result = schema.safeParse(req[key]);
      if (!result.success) {
        // Only what a form needs; internal details (regex patterns, etc.) are not echoed back.
        issues.push(
          ...result.error.issues.map((i) => ({ location: key, path: i.path, code: i.code, message: i.message })),
        );
        continue;
      }
      if (key === "query") res.locals.query = result.data;
      else req[key] = result.data;
    }

    if (issues.length) return next(new AppError(ERROR_CODES.VALIDATION_ERROR, undefined, issues));
    next();
  };
