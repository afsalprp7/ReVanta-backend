import type { CookieOptions, Request, RequestHandler } from "express";
import { API_PREFIX, COOKIES, TOKEN_TTL } from "@revanta/constants";
import { AppError, ERROR_CODES } from "@revanta/errors";
import { sendSuccess } from "@revanta/response";
import { isProduction } from "../../config/env";
import { cleanIp } from "../../lib/ip";
import { auditAdminLogout, adminLogin, adminVerifyCode } from "./admin-auth.service";
import { endAdminSession } from "./admin-session";
import type { AdminLoginInput, AdminVerifyInput } from "./admin-auth.schema";

// The admin cookie: JavaScript can't read it, only sent over HTTPS in production,
// never sent from other websites (Strict), and only sent to /api/v1/admin routes.
const adminCookie: CookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "strict",
  path: `${API_PREFIX}/admin`,
};

function getIp(req: Request): string {
  return cleanIp(req.ip ?? "");
}

export const AdminAuthController = {
  /** POST /admin/auth/login  { email, password } -> emails a code */
  login: (async (req, res) => {
    await adminLogin(req.body as AdminLoginInput, getIp(req));
    sendSuccess(res, "Code sent to your email");
  }) satisfies RequestHandler,

  /** POST /admin/auth/verify-otp  { email, code } -> sets the admin cookie */
  verifyOtp: (async (req, res) => {
    const { sessionKey, admin } = await adminVerifyCode(req.body as AdminVerifyInput, getIp(req), req.get("user-agent"));
    res.cookie(COOKIES.ADMIN, sessionKey, { ...adminCookie, maxAge: TOKEN_TTL.ADMIN_SECONDS * 1000 });
    sendSuccess(res, "Logged in", { admin });
  }) satisfies RequestHandler,

  /** GET /admin/auth/me */
  me: (async (req, res) => {
    // adminOnly already checked the session and put the admin on req.admin.
    if (!req.admin) {
      throw new AppError(ERROR_CODES.UNAUTHORIZED);
    }
    sendSuccess(res, "OK", { admin: req.admin });
  }) satisfies RequestHandler,

  /** POST /admin/auth/logout */
  logout: (async (req, res) => {
    const sessionKey: unknown = req.cookies?.[COOKIES.ADMIN];
    if (typeof sessionKey === "string" && sessionKey) {
      await endAdminSession(sessionKey);
    }
    if (req.admin) {
      await auditAdminLogout(req.admin.id, getIp(req));
    }
    res.clearCookie(COOKIES.ADMIN, adminCookie);
    sendSuccess(res, "Logged out");
  }) satisfies RequestHandler,
};
