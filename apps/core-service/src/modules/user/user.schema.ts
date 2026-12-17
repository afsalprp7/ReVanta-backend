import { z } from "zod";
import { INDIAN_PHONE_REGEX, KERALA_DISTRICTS, KERALA_MAP_BOX } from "@revanta/constants";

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

/**
 * An Indian mobile number. People type it many ways ("98470 12345", "+91-9847012345"),
 * so we remove spaces and dashes, check it, and always save it as +91XXXXXXXXXX.
 */
const indianPhone = z
  .string()
  .transform((v) => v.replace(/[\s-]/g, ""))
  .pipe(z.string().regex(INDIAN_PHONE_REGEX, "Enter a valid 10-digit mobile number"))
  .transform((v) => `+91${v.slice(-10)}`);

/** A point on the map. Must be inside Kerala. */
const OUTSIDE_KERALA = "This location is outside Kerala";
const keralaPoint = z
  .object({
    lat: z.number().min(KERALA_MAP_BOX.minLat, OUTSIDE_KERALA).max(KERALA_MAP_BOX.maxLat, OUTSIDE_KERALA),
    lng: z.number().min(KERALA_MAP_BOX.minLng, OUTSIDE_KERALA).max(KERALA_MAP_BOX.maxLng, OUTSIDE_KERALA),
  })
  .strict();

/**
 * Short name of a place, e.g. "Pattambi, Palakkad" (English or Malayalam).
 * Shop owners will see it, so the same safety rule as names: no < > or hidden characters.
 */
const placeName = z
  .string()
  .transform((v) => v.trim().replace(/\s+/g, " "))
  .pipe(z.string().min(2, "Place name is too short").max(120, "Place name is too long").regex(NAME_REGEX, "Place name has invalid characters"));

/**
 * PATCH /users/me/profile. Send only what you want to change.
 * location: null removes the saved location (and its place name).
 * placeName is the name of the location, so it is only accepted together with a location.
 */
export const profileSchema = z
  .object({
    phone: indianPhone.optional(),
    whatsappEnabled: z.boolean().optional(),
    district: z.enum(KERALA_DISTRICTS, "Choose a district in Kerala").optional(),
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
