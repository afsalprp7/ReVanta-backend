import type { RequestHandler } from "express";
import { sendSuccess } from "@revanta/response";
import { setAuthCookies } from "./auth.cookies";
import { requestLoginCode, verifyLoginCode } from "./auth.service";
import type { RequestOtpInput, VerifyOtpInput } from "./auth.schema";

export const AuthController = {
  /** POST /auth/otp/request  { email } */
  requestOtp: (async (req, res) => {
    await requestLoginCode(req.body as RequestOtpInput);
    sendSuccess(res, "If this email is valid, a code has been sent.");
  }) satisfies RequestHandler,

  /** POST /auth/otp/verify  { email, code } — sets the login cookies. Tokens never go in the body. */
  verifyOtp: (async (req, res) => {
    const { user, needsOnboarding, tokens } = await verifyLoginCode(req.body as VerifyOtpInput, {
      userAgent: req.get("user-agent"),
      ip: req.ip,
    });
    setAuthCookies(res, tokens);
    sendSuccess(res, "Logged in", { user, needsOnboarding });
  }) satisfies RequestHandler,
};
