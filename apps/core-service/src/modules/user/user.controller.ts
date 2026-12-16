import type { RequestHandler } from "express";
import { AppError, ERROR_CODES } from "@revanta/errors";
import { sendSuccess } from "@revanta/response";
import { setAccessCookie } from "../auth/auth.cookies";
import { signAccessToken } from "../auth/token.service";
import { completeOnboarding } from "./user.service";
import type { OnboardingInput } from "./user.schema";

export const UserController = {
  /** PATCH /users/me/onboarding  { name, intent }: the one-time welcome screen. */
  onboarding: (async (req, res) => {
    if (!req.user) throw new AppError(ERROR_CODES.UNAUTHORIZED);
    const session = await completeOnboarding(req.user.id, req.body as OnboardingInput);
    // Roles changed: give a fresh access token now instead of waiting up to 15 min for a refresh.
    setAccessCookie(res, signAccessToken(session.user));
    sendSuccess(res, "Welcome to Re-Vanta", session);
  }) satisfies RequestHandler,
};
