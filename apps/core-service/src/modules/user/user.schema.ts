import { z } from "zod";
import { indianPhone, keralaDistrict, keralaPoint, personName, placeName } from "../../lib/fields";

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

/**
 * PATCH /users/me/profile. Send only what you want to change.
 * location: null removes the saved location (and its place name).
 * placeName is the name of the location, so it is only accepted together with a location.
 */
export const profileSchema = z
  .object({
    phone: indianPhone.optional(),
    whatsappEnabled: z.boolean().optional(),
    district: keralaDistrict.optional(),
    location: keralaPoint.nullable().optional(),
    placeName: placeName.nullable().optional(),
  })
  .strict()
  .refine((body) => Object.keys(body).length > 0, "Nothing to update")
  .refine((body) => body.placeName === undefined || body.location !== undefined, {
    message: "Send placeName together with location",
    path: ["placeName"],
  });

export type ProfileInput = z.infer<typeof profileSchema>;
