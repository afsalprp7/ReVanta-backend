import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import { TOKEN_TTL, USER_ROLES } from "@revanta/constants";
import { AppError, ERROR_CODES } from "@revanta/errors";
import type { AuthUser } from "@revanta/types";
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

const ROLE_VALUES = new Set<string>(Object.values(USER_ROLES));

/**
 * Verifies the access JWT. Only HS256 is accepted (blocks "alg: none" / algorithm-swap tricks).
 * TOKEN_EXPIRED tells the frontend to call /auth/refresh; anything else means "log in again".
 */
export const verifyAccessToken = (token: string): AuthUser => {
  let payload: jwt.JwtPayload | string;
  try {
    payload = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      algorithms: ["HS256"],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) throw new AppError(ERROR_CODES.TOKEN_EXPIRED);
    throw new AppError(ERROR_CODES.INVALID_TOKEN);
  }

  const { sub, email, roles } = payload as jwt.JwtPayload;
  if (
    typeof sub !== "string" ||
    typeof email !== "string" ||
    !Array.isArray(roles) ||
    !roles.every((r) => typeof r === "string" && ROLE_VALUES.has(r))
  ) {
    throw new AppError(ERROR_CODES.INVALID_TOKEN);
  }
  return { id: sub, email, roles: roles as AuthUser["roles"] };
};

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
