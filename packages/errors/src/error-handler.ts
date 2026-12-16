import type { ErrorRequestHandler } from "express";
import type { Logger } from "pino";
import { ZodError } from "zod";
import { sendError } from "@revanta/response";
import { AppError } from "./app-error";
import { ERROR_CODES } from "./error-codes";

export const createErrorHandler = (logger: Logger): ErrorRequestHandler => {
  return (err, req, res, _next) => {
    if (err instanceof AppError) {
      logger.warn({ method: req.method, url: req.originalUrl, code: err.code }, err.message);
      return sendError(res, err.message, err.statusCode, err.code, err.details);
    }

    if (err instanceof ZodError) {
      const { code, statusCode, message } = ERROR_CODES.VALIDATION_ERROR;
      return sendError(res, message, statusCode, code, err.issues);
    }

    // Malformed JSON body / body too large from express.json()
    if (typeof err?.status === "number" && err.status >= 400 && err.status < 500 && err.expose) {
      const message = err.type === "entity.parse.failed" ? "Request body is not valid JSON" : err.message;
      return sendError(res, message, err.status, ERROR_CODES.BAD_REQUEST.code);
    }

    logger.error({ err, method: req.method, url: req.originalUrl }, "Unhandled error");
    const { code, statusCode, message } = ERROR_CODES.INTERNAL_SERVER_ERROR;
    return sendError(res, message, statusCode, code);
  };
};
