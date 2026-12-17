import { randomUUID } from "node:crypto";
import { TOKEN_TTL } from "@revanta/constants";
import { randomToken, sha256 } from "@revanta/utils";
import { prisma } from "../../config/database";
import { AccountStatus } from "../../generated/prisma/client";

/*
 * Admin sessions.
 * The admin's cookie holds a long random key. The database only keeps a scrambled copy (sha256),
 * so even someone who reads the database cannot log in as an admin.
 * Sessions live in the refresh_tokens table (rows with admin_id set) and last 8 hours.
 */

/** Starts a session and returns the key to put in the cookie. */
export async function createAdminSession(adminId: string, ip: string, userAgent?: string): Promise<string> {
  const sessionKey = randomToken(32);
  await prisma.refreshToken.create({
    data: {
      adminId,
      tokenHash: sha256(sessionKey),
      familyId: randomUUID(),
      ip,
      userAgent: userAgent?.slice(0, 512),
      expiresAt: new Date(Date.now() + TOKEN_TTL.ADMIN_SECONDS * 1000),
    },
  });
  return sessionKey;
}

/** Returns the admin for this session key, or null if the session is unknown, ended or expired. */
export async function findAdminBySession(sessionKey: string) {
  const session = await prisma.refreshToken.findUnique({
    where: { tokenHash: sha256(sessionKey) },
    include: { admin: { select: { id: true, email: true, name: true, role: true, status: true } } },
  });

  if (!session || !session.admin) {
    return null;
  }
  if (session.revokedAt || session.expiresAt <= new Date()) {
    return null;
  }
  if (session.admin.status !== AccountStatus.ACTIVE) {
    return null;
  }
  return session.admin;
}

/** Ends a session (logout). Does nothing if the key is unknown. */
export async function endAdminSession(sessionKey: string): Promise<void> {
  await prisma.refreshToken.updateMany({
    where: { tokenHash: sha256(sessionKey), adminId: { not: null }, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
