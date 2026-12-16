import type { ErrorDefinition } from "./error-codes";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;
  public readonly isOperational = true;

  constructor(error: ErrorDefinition, message?: string, details?: unknown) {
    super(message ?? error.message);
    this.name = "AppError";
    this.statusCode = error.statusCode;
    this.code = error.code;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}
