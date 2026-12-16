import type { CookieOptions, Response } from "express";
import { API_PREFIX, COOKIES, TOKEN_TTL } from "@revanta/constants";
import { isProduction } from "../../config/env";
import type { IssuedTokens } from "./token.service";

/**
 * httpOnly: JavaScript cannot read the cookies (protects against XSS token theft).
 * SameSite=Lax + the Origin check in app.ts protect against CSRF.
 * Secure in production: only sent over HTTPS.
 */
const base: CookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "lax",
};

/** The refresh token is only sent to /auth routes, not on every API call. */
const REFRESH_PATH = `${API_PREFIX}/auth`;

/** Replaces only the access cookie, e.g. after the user's roles change. */
export const setAccessCookie = (res: Response, accessToken: string): void => {
  res.cookie(COOKIES.ACCESS, accessToken, {
    ...base,
    path: "/",
    maxAge: TOKEN_TTL.ACCESS_SECONDS * 1000,
  });
};

export const setAuthCookies = (res: Response, tokens: IssuedTokens): void => {
  setAccessCookie(res, tokens.accessToken);
  res.cookie(COOKIES.REFRESH, tokens.refreshToken, {
    ...base,
    path: REFRESH_PATH,
    maxAge: TOKEN_TTL.REFRESH_SECONDS * 1000,
  });
};

export const clearAuthCookies = (res: Response): void => {
  res.clearCookie(COOKIES.ACCESS, { ...base, path: "/" });
  res.clearCookie(COOKIES.REFRESH, { ...base, path: REFRESH_PATH });
};
