import { OTP } from "@revanta/constants";
import { AppError, ERROR_CODES } from "@revanta/errors";
import { generateOtp, hmacSha256, safeEqual } from "@revanta/utils";
import { prisma } from "../../config/database";
import { env } from "../../config/env";
import { OtpPurpose } from "../../generated/prisma/client";

/** The hash also covers email + purpose, so a code is only valid for the login it was made for. */
const hashCode = (email: string, purpose: OtpPurpose, code: string) =>
  hmacSha256(env.OTP_SECRET, `${purpose}:${email}:${code}`);

/**
 * Creates a new code for this email and returns it (the caller emails it).
 * Throws TOO_MANY_REQUESTS after OTP.MAX_REQUESTS_PER_WINDOW codes in the window.
 * The limit is counted in the DB, so it survives restarts and applies to any email,
 * which means it reveals nothing about whether an account exists.
 */
export const createOtp = async (email: string, purpose: OtpPurpose): Promise<string> => {
  const windowStart = new Date(Date.now() - OTP.REQUEST_WINDOW_SECONDS * 1000);
  const recent = await prisma.otpCode.count({
    where: { email, purpose, createdAt: { gte: windowStart } },
  });
  if (recent >= OTP.MAX_REQUESTS_PER_WINDOW) {
    throw new AppError(ERROR_CODES.TOO_MANY_REQUESTS, "Too many codes requested. Try again in a few minutes.");
  }

  const code = generateOtp(OTP.LENGTH);
  await prisma.$transaction([
    // Only the newest code works: older unused codes for this email are burned.
    prisma.otpCode.updateMany({
      where: { email, purpose, usedAt: null },
      data: { usedAt: new Date() },
    }),
    prisma.otpCode.create({
      data: {
        email,
        purpose,
        codeHash: hashCode(email, purpose, code),
        expiresAt: new Date(Date.now() + OTP.TTL_SECONDS * 1000),
      },
    }),
  ]);
  return code;
};

/**
 * Checks a code. On success the code is used up and cannot be used again.
 * Every failure returns the same INVALID_OTP error (no hint about which check failed).
 */
export const consumeOtp = async (email: string, purpose: OtpPurpose, code: string): Promise<void> => {
  const invalid = new AppError(ERROR_CODES.INVALID_OTP);

  const otp = await prisma.otpCode.findFirst({
    where: { email, purpose, usedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (!otp) throw invalid;

  // Count the attempt first, atomically, so parallel guesses cannot skip the limit.
  const counted = await prisma.otpCode.updateMany({
    where: { id: otp.id, usedAt: null, attempts: { lt: OTP.MAX_ATTEMPTS } },
    data: { attempts: { increment: 1 } },
  });
  if (counted.count === 0) throw invalid;

  if (!safeEqual(otp.codeHash, hashCode(email, purpose, code))) throw invalid;

  // Mark used; if two correct requests race, only one wins.
  const used = await prisma.otpCode.updateMany({
    where: { id: otp.id, usedAt: null },
    data: { usedAt: new Date() },
  });
  if (used.count === 0) throw invalid;
};
