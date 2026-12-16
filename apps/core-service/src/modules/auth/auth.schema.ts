import { z } from "zod";
import { OTP_REGEX } from "@revanta/constants";

/** Emails are compared in lowercase so "A@x.com" and "a@x.com" are one account. */
const email = z.string().trim().toLowerCase().pipe(z.email().max(254));

export const requestOtpSchema = z.object({ email }).strict();

export const verifyOtpSchema = z
  .object({
    email,
    code: z.string().trim().regex(OTP_REGEX, "Code must be 6 digits"),
  })
  .strict();

export type RequestOtpInput = z.infer<typeof requestOtpSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
