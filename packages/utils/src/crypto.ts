import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

export const sha256 = (value: string): string => createHash("sha256").update(value).digest("hex");

/** Keyed hash: a leaked DB alone is not enough to brute-force short codes. */
export const hmacSha256 = (secret: string, value: string): string =>
  createHmac("sha256", secret).update(value).digest("hex");

/** URL-safe random token, e.g. for refresh tokens. */
export const randomToken = (bytes = 32): string => randomBytes(bytes).toString("base64url");

/** Numeric one-time code, zero-padded. */
export const generateOtp = (length = 6): string =>
  randomInt(0, 10 ** length).toString().padStart(length, "0");

/** Constant-time comparison of two strings (e.g. two hex hashes). */
export const safeEqual = (a: string, b: string): boolean => {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
};
