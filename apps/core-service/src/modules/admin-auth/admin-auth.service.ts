import { ADMIN_LOGIN } from "@revanta/constants";
import { AppError, ERROR_CODES } from "@revanta/errors";
import { prisma } from "../../config/database";
import { sendOtpEmail } from "../../lib/mailer";
import { checkPassword, hashPassword } from "../../lib/password";
import { AccountStatus, OtpPurpose } from "../../generated/prisma/client";
import { consumeOtp, createOtp } from "../auth/otp.service";
import { createAdminSession } from "./admin-session";
import type { AdminLoginInput, AdminVerifyInput } from "./admin-auth.schema";

// Used when the email is unknown, so a wrong email takes as long as a wrong password
// (otherwise the response time would tell an attacker which emails are admins).
const FAKE_HASH_PROMISE = hashPassword("not-a-real-password-just-for-timing");

/** Writes one line to the audit log. */
async function audit(action: string, ip: string, adminId: string | null, details?: Record<string, string>) {
  await prisma.auditLog.create({
    data: { action, ip, adminId, targetType: "admin", targetId: adminId, details },
  });
}

/**
 * Step 1: email + password. If correct, emails a 6-digit code.
 * 5 wrong passwords in a row lock the account for 15 minutes.
 */
export async function adminLogin({ email, password }: AdminLoginInput, ip: string): Promise<void> {
  const wrongEmailOrPassword = new AppError(ERROR_CODES.INVALID_CREDENTIALS, "Wrong email or password");
  const admin = await prisma.admin.findUnique({ where: { email } });

  if (!admin) {
    await checkPassword(password, await FAKE_HASH_PROMISE);
    await audit("ADMIN_LOGIN_FAILED", ip, null, { email, reason: "unknown email" });
    throw wrongEmailOrPassword;
  }

  const isLocked = admin.lockedUntil !== null && admin.lockedUntil > new Date();
  if (isLocked) {
    await audit("ADMIN_LOGIN_FAILED", ip, admin.id, { reason: "account locked" });
    throw new AppError(ERROR_CODES.ACCOUNT_LOCKED, `Too many wrong passwords. Try again in ${ADMIN_LOGIN.LOCK_MINUTES} minutes.`);
  }

  const passwordIsRight = await checkPassword(password, admin.passwordHash);

  if (!passwordIsRight) {
    // +1 in the database itself, so two wrong tries at the same moment both count.
    const updated = await prisma.admin.update({
      where: { id: admin.id },
      data: { failedLogins: { increment: 1 } },
    });
    const failedLogins = updated.failedLogins;

    if (failedLogins >= ADMIN_LOGIN.MAX_FAILED_LOGINS) {
      const lockedUntil = new Date(Date.now() + ADMIN_LOGIN.LOCK_MINUTES * 60 * 1000);
      await prisma.admin.update({ where: { id: admin.id }, data: { failedLogins: 0, lockedUntil } });
      await audit("ADMIN_LOCKED", ip, admin.id, { reason: `${failedLogins} wrong passwords` });
    } else {
      await audit("ADMIN_LOGIN_FAILED", ip, admin.id, { reason: "wrong password" });
    }
    throw wrongEmailOrPassword;
  }

  // Password is right. A suspended admin gets the same answer as a wrong password.
  if (admin.status !== AccountStatus.ACTIVE) {
    await audit("ADMIN_LOGIN_FAILED", ip, admin.id, { reason: "account not active" });
    throw wrongEmailOrPassword;
  }

  await prisma.admin.update({ where: { id: admin.id }, data: { failedLogins: 0, lockedUntil: null } });
  const code = await createOtp(email, OtpPurpose.ADMIN_LOGIN);
  await sendOtpEmail(email, code);
}

/**
 * Step 2: the emailed code. A code only exists after a correct password, so a right code
 * means both steps passed. Returns the session key for the cookie.
 */
export async function adminVerifyCode({ email, code }: AdminVerifyInput, ip: string, userAgent?: string) {
  await consumeOtp(email, OtpPurpose.ADMIN_LOGIN, code);

  const admin = await prisma.admin.findUnique({ where: { email } });
  if (!admin || admin.status !== AccountStatus.ACTIVE) {
    throw new AppError(ERROR_CODES.INVALID_OTP);
  }

  const sessionKey = await createAdminSession(admin.id, ip, userAgent);
  await prisma.admin.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });
  await audit("ADMIN_LOGIN_SUCCESS", ip, admin.id);

  return {
    sessionKey,
    admin: { id: admin.id, email: admin.email, name: admin.name, role: admin.role },
  };
}

/** Writes the logout to the audit log. */
export async function auditAdminLogout(adminId: string, ip: string): Promise<void> {
  await audit("ADMIN_LOGOUT", ip, adminId);
}
