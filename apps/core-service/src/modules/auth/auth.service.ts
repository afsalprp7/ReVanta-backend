import { AppError, ERROR_CODES } from "@revanta/errors";
import { logger } from "@revanta/logger";
import { sha256 } from "@revanta/utils";
import { prisma } from "../../config/database";
import { sendOtpEmail } from "../../lib/mailer";
import { AccountStatus, OtpPurpose, type UserRole } from "../../generated/prisma/client";
import { consumeOtp, createOtp } from "./otp.service";
import { createRefreshToken, issueTokens, signAccessToken, type IssuedTokens } from "./token.service";
import type { RequestOtpInput, VerifyOtpInput } from "./auth.schema";

/** Same for every email (new, existing or suspended), so the response reveals nothing. */
export const requestLoginCode = async ({ email }: RequestOtpInput): Promise<void> => {
  const code = await createOtp(email, OtpPurpose.USER_LOGIN);
  await sendOtpEmail(email, code);
};

export interface PublicUser {
  id: string;
  email: string;
  name: string | null;
  roles: UserRole[];
}

export interface LoginResult {
  user: PublicUser;
  /** True until the user has finished the one-time welcome screen (name + what they want to do). */
  needsOnboarding: boolean;
  tokens: IssuedTokens;
}

/** Checks the code, creates the account on first login, and starts a session. */
export const verifyLoginCode = async (
  { email, code }: VerifyOtpInput,
  ctx: { userAgent?: string; ip?: string },
): Promise<LoginResult> => {
  await consumeOtp(email, OtpPurpose.USER_LOGIN, code);

  // upsert: login and signup are the same flow. New accounts start as SELLER (schema default).
  const user = await prisma.user.upsert({
    where: { email },
    create: { email },
    update: {},
    select: { id: true, email: true, name: true, roles: true, status: true },
  });

  if (user.status !== AccountStatus.ACTIVE) {
    throw new AppError(ERROR_CODES.ACCOUNT_SUSPENDED);
  }

  const tokens = await issueTokens(user, ctx);
  const { status: _status, ...publicUser } = user;
  return { user: publicUser, needsOnboarding: !user.name, tokens };
};

/** If an old refresh token comes back within this window, assume two tabs refreshed at once. */
const REFRESH_RACE_GRACE_MS = 30_000;

export type RefreshResult =
  | { ok: true; tokens: IssuedTokens }
  /** clearCookies=false when another request has probably just set fresh cookies. */
  | { ok: false; error: AppError; clearCookies: boolean };

/**
 * Swaps a refresh token for a new access + refresh pair (rotation).
 * Each refresh token works once. If an already-used token is presented later, someone
 * may have copied it, so the whole session family is revoked (stolen-token detection).
 */
export const refreshSession = async (
  refreshToken: string | undefined,
  ctx: { userAgent?: string; ip?: string },
): Promise<RefreshResult> => {
  const fail = (error: AppError, clearCookies = true): RefreshResult => ({ ok: false, error, clearCookies });
  if (!refreshToken) return fail(new AppError(ERROR_CODES.UNAUTHORIZED));

  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash: sha256(refreshToken) },
    include: { user: { select: { id: true, email: true, roles: true, status: true } } },
  });
  if (!stored?.user) return fail(new AppError(ERROR_CODES.INVALID_TOKEN));

  const revokeFamily = () =>
    prisma.refreshToken.updateMany({
      where: { familyId: stored.familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

  if (stored.revokedAt) {
    if (Date.now() - stored.revokedAt.getTime() < REFRESH_RACE_GRACE_MS) {
      return fail(new AppError(ERROR_CODES.INVALID_TOKEN), false);
    }
    await revokeFamily();
    logger.warn({ userId: stored.user.id, familyId: stored.familyId }, "Refresh token reuse detected; session revoked");
    return fail(new AppError(ERROR_CODES.INVALID_TOKEN));
  }

  if (stored.expiresAt <= new Date()) return fail(new AppError(ERROR_CODES.TOKEN_EXPIRED));

  if (stored.user.status !== AccountStatus.ACTIVE) {
    await revokeFamily();
    return fail(new AppError(ERROR_CODES.ACCOUNT_SUSPENDED));
  }

  // Revoke the old token atomically; if another request beat us to it, treat it as the tab race.
  const revoked = await prisma.refreshToken.updateMany({
    where: { id: stored.id, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  if (revoked.count === 0) return fail(new AppError(ERROR_CODES.INVALID_TOKEN), false);

  return {
    ok: true,
    tokens: {
      // Roles are re-read from the DB, so role changes apply at the next refresh (≤ 15 min).
      accessToken: signAccessToken(stored.user),
      refreshToken: await createRefreshToken(stored.user.id, ctx, stored.familyId),
    },
  };
};

/** Ends this device's session. Safe to call with a missing or invalid token. */
export const logout = async (refreshToken: string | undefined): Promise<void> => {
  if (!refreshToken) return;
  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash: sha256(refreshToken) },
    select: { familyId: true },
  });
  if (!stored) return;
  await prisma.refreshToken.updateMany({
    where: { familyId: stored.familyId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
};

/** Ends every session of this user, on all devices. */
export const logoutAll = async (userId: string): Promise<void> => {
  await prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
};

/** The logged-in user's profile, fresh from the DB. */
export const getMe = async (userId: string): Promise<{ user: PublicUser; needsOnboarding: boolean }> => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true, roles: true, status: true },
  });
  if (!user) throw new AppError(ERROR_CODES.UNAUTHORIZED);
  if (user.status !== AccountStatus.ACTIVE) throw new AppError(ERROR_CODES.ACCOUNT_SUSPENDED);
  const { status: _status, ...publicUser } = user;
  return { user: publicUser, needsOnboarding: !user.name };
};
