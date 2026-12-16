import { z } from "zod";

/**
 * A person's display name, in any script (Malayalam included).
 * Blocks control characters, angle brackets and bidi-override characters (used to disguise text).
 * Zero-width joiners stay allowed: Malayalam spelling needs them.
 */
const NAME_REGEX = /^[^\p{Cc}<>‪-‮⁦-⁩]+$/u;

export const personName = z
  .string()
  .transform((v) => v.trim().replace(/\s+/g, " "))
  .pipe(z.string().min(2, "Name is too short").max(80, "Name is too long").regex(NAME_REGEX, "Name has invalid characters"));

/** What the user picked on the welcome screen. */
export const ONBOARDING_INTENTS = ["SELL", "LOCAL_SHOP", "WHOLESALER"] as const;
export type OnboardingIntent = (typeof ONBOARDING_INTENTS)[number];

export const onboardingSchema = z
  .object({
    name: personName,
    intent: z.enum(ONBOARDING_INTENTS),
  })
  .strict();

export type OnboardingInput = z.infer<typeof onboardingSchema>;
