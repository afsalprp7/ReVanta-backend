import type { RequestHandler } from "express";
import { COOKIES } from "@revanta/constants";
import { AppError, ERROR_CODES } from "@revanta/errors";
import { sendSuccess } from "@revanta/response";
import { clearAuthCookies, setAuthCookies } from "./auth.cookies";
import { getMe, logout, logoutAll, refreshSession, requestLoginCode, verifyLoginCode } from "./auth.service";
import type { RequestOtpInput, VerifyOtpInput } from "./auth.schema";

const sessionContext = (req: Parameters<RequestHandler>[0]) => ({
  userAgent: req.get("user-agent"),
  ip: req.ip,
});

const refreshCookie = (req: Parameters<RequestHandler>[0]): string | undefined => {
  const value: unknown = req.cookies?.[COOKIES.REFRESH];
  return typeof value === "string" && value ? value : undefined;
};

export const AuthController = {
  /** POST /auth/otp/request  { email } */
  requestOtp: (async (req, res) => {
    await requestLoginCode(req.body as RequestOtpInput);
    sendSuccess(res, "If this email is valid, a code has been sent.");
  }) satisfies RequestHandler,

  /** POST /auth/otp/verify  { email, code }: sets the login cookies. Tokens never go in the body. */
  verifyOtp: (async (req, res) => {
    const { user, needsOnboarding, tokens } = await verifyLoginCode(req.body as VerifyOtpInput, sessionContext(req));
    setAuthCookies(res, tokens);
    sendSuccess(res, "Logged in", { user, needsOnboarding });
  }) satisfies RequestHandler,

  /** POST /auth/refresh: new cookies from the refresh cookie. */
  refresh: (async (req, res) => {
    const result = await refreshSession(refreshCookie(req), sessionContext(req));
    if (!result.ok) {
      if (result.clearCookies) clearAuthCookies(res);
      throw result.error;
    }
    setAuthCookies(res, result.tokens);
    sendSuccess(res, "Session refreshed");
  }) satisfies RequestHandler,

  /** POST /auth/logout: works even when the access token has expired. */
  logout: (async (req, res) => {
    await logout(refreshCookie(req));
    clearAuthCookies(res);
    sendSuccess(res, "Logged out");
  }) satisfies RequestHandler,

  /** POST /auth/logout-all: every device. Requires login. */
  logoutAll: (async (req, res) => {
    if (!req.user) throw new AppError(ERROR_CODES.UNAUTHORIZED);
    await logoutAll(req.user.id);
    clearAuthCookies(res);
    sendSuccess(res, "Logged out on all devices");
  }) satisfies RequestHandler,

  /** GET /auth/me */
  me: (async (req, res) => {
    if (!req.user) throw new AppError(ERROR_CODES.UNAUTHORIZED);
    sendSuccess(res, "OK", await getMe(req.user.id));
  }) satisfies RequestHandler,
};
