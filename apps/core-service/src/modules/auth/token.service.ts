import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import { TOKEN_TTL } from "@revanta/constants";
import { randomToken, sha256 } from "@revanta/utils";
import { prisma } from "../../config/database";
import { env } from "../../config/env";
import type { UserRole } from "../../generated/prisma/client";

const JWT_ISSUER = "revanta";
const JWT_AUDIENCE = "revanta-user";

export interface IssuedTokens {
  accessToken: string;
  refreshToken: string;
}

interface SessionContext {
  userAgent?: string;
  ip?: string;
}

/** Short-lived JWT (15 min). Holds only what route guards need, no personal data beyond email. */
export const signAccessToken = (user: { id: string; email: string; roles: UserRole[] }): string =>
  jwt.sign({ email: user.email, roles: user.roles }, env.JWT_ACCESS_SECRET, {
    algorithm: "HS256",
    subject: user.id,
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
    expiresIn: TOKEN_TTL.ACCESS_SECONDS,
  });

/**
 * Long-lived random refresh token (30 days). Only its SHA-256 hash is stored, so a DB leak
 * does not leak working tokens. familyId groups a token with the ones it is rotated into
 * (A2 uses it to detect a stolen token being reused).
 */
export const createRefreshToken = async (
  userId: string,
  ctx: SessionContext,
  familyId: string = randomUUID(),
): Promise<string> => {
  const token = randomToken(32);
  await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash: sha256(token),
      familyId,
      userAgent: ctx.userAgent?.slice(0, 512),
      ip: ctx.ip,
      expiresAt: new Date(Date.now() + TOKEN_TTL.REFRESH_SECONDS * 1000),
    },
  });
  return token;
};

export const issueTokens = async (
  user: { id: string; email: string; roles: UserRole[] },
  ctx: SessionContext,
): Promise<IssuedTokens> => ({
  accessToken: signAccessToken(user),
  refreshToken: await createRefreshToken(user.id, ctx),
});
