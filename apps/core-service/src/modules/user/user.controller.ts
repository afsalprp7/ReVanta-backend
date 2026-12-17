import type { RequestHandler } from "express";
import { AppError, ERROR_CODES } from "@revanta/errors";
import { sendSuccess } from "@revanta/response";
import { setAccessCookie } from "../auth/auth.cookies";
import { signAccessToken } from "../auth/token.service";
import { completeOnboarding, getProfile, updateProfile } from "./user.service";
import type { OnboardingInput, ProfileInput } from "./user.schema";

export const UserController = {
  /** PATCH /users/me/onboarding  { name, intent }: the one-time welcome screen. */
  onboarding: (async (req, res) => {
    if (!req.user) throw new AppError(ERROR_CODES.UNAUTHORIZED);
    const session = await completeOnboarding(req.user.id, req.body as OnboardingInput);
    // Roles changed: give a fresh access token now instead of waiting up to 15 min for a refresh.
    setAccessCookie(res, signAccessToken(session.user));
    sendSuccess(res, "Welcome to Re-Vanta", session);
  }) satisfies RequestHandler,

  /** GET /users/me/profile: phone, WhatsApp on/off, district, map location. */
  getProfile: (async (req, res) => {
    if (!req.user) throw new AppError(ERROR_CODES.UNAUTHORIZED);
    const profile = await getProfile(req.user.id);
    sendSuccess(res, "Profile", { profile });
  }) satisfies RequestHandler,

  /** PATCH /users/me/profile: saves only the fields that were sent. */
  updateProfile: (async (req, res) => {
    if (!req.user) throw new AppError(ERROR_CODES.UNAUTHORIZED);
    const profile = await updateProfile(req.user.id, req.body as ProfileInput);
    sendSuccess(res, "Profile saved", { profile });
  }) satisfies RequestHandler,
};
