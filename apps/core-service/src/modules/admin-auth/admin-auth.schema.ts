import { z } from "zod";
import { OTP_REGEX } from "@revanta/constants";

const email = z.string().trim().toLowerCase().pipe(z.email().max(254));

export const adminLoginSchema = z
  .object({
    email,
    // Only a length check here; the real check is against the saved password.
    password: z.string().min(1).max(200),
  })
  .strict();

export const adminVerifySchema = z
  .object({
    email,
    code: z.string().trim().regex(OTP_REGEX, "Code must be 6 digits"),
  })
  .strict();

export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
export type AdminVerifyInput = z.infer<typeof adminVerifySchema>;
