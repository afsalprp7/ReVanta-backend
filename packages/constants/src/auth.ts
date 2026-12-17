export const COOKIES = {
  ACCESS: "rv_access",
  REFRESH: "rv_refresh",
  ADMIN: "rv_admin",
} as const;

export const TOKEN_TTL = {
  ACCESS_SECONDS: 15 * 60,
  REFRESH_SECONDS: 30 * 24 * 60 * 60,
  ADMIN_SECONDS: 8 * 60 * 60,
} as const;

export const ADMIN_LOGIN = {
  /** Wrong passwords in a row before the admin account is locked. */
  MAX_FAILED_LOGINS: 5,
  LOCK_MINUTES: 15,
} as const;

export const OTP = {
  LENGTH: 6,
  TTL_SECONDS: 10 * 60,
  /** Wrong guesses allowed per code before it is burned. */
  MAX_ATTEMPTS: 5,
  /** Codes one email can request per window. */
  MAX_REQUESTS_PER_WINDOW: 3,
  REQUEST_WINDOW_SECONDS: 15 * 60,
} as const;
