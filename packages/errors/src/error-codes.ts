export const ERROR_CODES = {
  INTERNAL_SERVER_ERROR: { code: "INTERNAL_SERVER_ERROR", statusCode: 500, message: "Internal server error" },
  BAD_REQUEST: { code: "BAD_REQUEST", statusCode: 400, message: "Bad request" },
  VALIDATION_ERROR: { code: "VALIDATION_ERROR", statusCode: 400, message: "Validation failed" },
  UNAUTHORIZED: { code: "UNAUTHORIZED", statusCode: 401, message: "Please sign in to continue" },
  INVALID_TOKEN: { code: "INVALID_TOKEN", statusCode: 401, message: "Invalid token" },
  TOKEN_EXPIRED: { code: "TOKEN_EXPIRED", statusCode: 401, message: "Token expired" },
  INVALID_OTP: { code: "INVALID_OTP", statusCode: 401, message: "Invalid or expired code" },
  INVALID_CREDENTIALS: { code: "INVALID_CREDENTIALS", statusCode: 401, message: "Invalid credentials" },
  FORBIDDEN: { code: "FORBIDDEN", statusCode: 403, message: "You do not have permission to do this" },
  IP_NOT_ALLOWED: { code: "IP_NOT_ALLOWED", statusCode: 403, message: "Access denied" },
  ACCOUNT_SUSPENDED: { code: "ACCOUNT_SUSPENDED", statusCode: 403, message: "Account suspended" },
  ACCOUNT_LOCKED: { code: "ACCOUNT_LOCKED", statusCode: 423, message: "Account locked, try again later" },
  SHOP_NOT_VERIFIED: { code: "SHOP_NOT_VERIFIED", statusCode: 403, message: "Your shop is not verified yet" },
  SUBSCRIPTION_REQUIRED: {
    code: "SUBSCRIPTION_REQUIRED",
    statusCode: 402,
    message: "This feature needs an active subscription",
  },
  NOT_FOUND: { code: "NOT_FOUND", statusCode: 404, message: "Not found" },
  CONFLICT: { code: "CONFLICT", statusCode: 409, message: "Conflict" },
  TOO_MANY_REQUESTS: { code: "TOO_MANY_REQUESTS", statusCode: 429, message: "Too many requests, try again later" },
  SERVICE_UNAVAILABLE: { code: "SERVICE_UNAVAILABLE", statusCode: 503, message: "Service temporarily unavailable" },
} as const;

export type ErrorDefinition = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];
export type ErrorCode = ErrorDefinition["code"];
