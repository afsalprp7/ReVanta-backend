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

/**
 * A new id in the same format Prisma uses for our tables (UUID version 7).
 * The first part is the current time, so new rows sort after old ones.
 * Only needed when we insert rows with plain SQL (Prisma makes ids by itself otherwise).
 */
export const newId = (): string => {
  const bytes = randomBytes(16);
  const now = BigInt(Date.now());
  // Bytes 0-5: the time in milliseconds
  for (let i = 0; i < 6; i++) {
    bytes[i] = Number((now >> BigInt(8 * (5 - i))) & 0xffn);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x70; // version 7
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // standard variant
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};
