import { AppError, ERROR_CODES } from "@revanta/errors";
import { prisma } from "../../config/database";
import { sendOtpEmail } from "../../lib/mailer";
import { AccountStatus, OtpPurpose } from "../../generated/prisma/client";
import { consumeOtp, createOtp } from "./otp.service";
import { issueTokens, type IssuedTokens } from "./token.service";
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
  roles: string[];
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
