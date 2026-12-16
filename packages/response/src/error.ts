import type { Response } from "express";
import type { ErrorResponse } from "./types";

export const sendError = (
  res: Response,
  message: string,
  statusCode = 500,
  code = "INTERNAL_SERVER_ERROR",
  details?: unknown,
): Response<ErrorResponse> =>
  res.status(statusCode).json({
    success: false,
    message,
    error: {
      code,
      ...(details !== undefined && { details }),
    },
  });
