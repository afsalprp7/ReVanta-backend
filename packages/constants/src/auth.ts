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

export const OTP = {
  LENGTH: 6,
  TTL_SECONDS: 5 * 60,
  MAX_ATTEMPTS: 5,
} as const;
