import { z } from "zod";
import { INDIAN_PHONE_REGEX, KERALA_DISTRICTS, KERALA_MAP_BOX } from "@revanta/constants";

/**
 * Form fields used in more than one place (profile, shop, ...), with the same rules everywhere.
 */

/**
 * Text that other people will see (names, shop names, addresses), in any script (Malayalam included).
 * Blocks control characters, angle brackets and bidi-override characters (used to disguise text).
 * Zero-width joiners stay allowed: Malayalam spelling needs them.
 */
const SAFE_TEXT_REGEX = /^[^\p{Cc}<>‪-‮⁦-⁩]+$/u;

/**
 * Safe text between min and max letters. Extra spaces are removed.
 *   safeText("Shop name", 2, 80)
 */
export function safeText(label: string, min: number, max: number) {
  return z
    .string()
    .transform((v) => v.trim().replace(/\s+/g, " "))
    .pipe(
      z
        .string()
        .min(min, `${label} is too short`)
        .max(max, `${label} is too long`)
        .regex(SAFE_TEXT_REGEX, `${label} has invalid characters`),
    );
}

/** A person's name. */
export const personName = safeText("Name", 2, 80);

/** Short name of a place, e.g. "Pattambi, Palakkad" (English or Malayalam). */
export const placeName = safeText("Place name", 2, 120);

/**
 * An Indian mobile number. People type it many ways ("98470 12345", "+91-9847012345"),
 * so we remove spaces and dashes, check it, and always save it as +91XXXXXXXXXX.
 */
export const indianPhone = z
  .string()
  .transform((v) => v.replace(/[\s-]/g, ""))
  .pipe(z.string().regex(INDIAN_PHONE_REGEX, "Enter a valid 10-digit mobile number"))
  .transform((v) => `+91${v.slice(-10)}`);

/** One of Kerala's 14 districts. */
export const keralaDistrict = z.enum(KERALA_DISTRICTS, "Choose a district in Kerala");

/** A point on the map. Must be inside Kerala. */
const OUTSIDE_KERALA = "This location is outside Kerala";
export const keralaPoint = z
  .object({
    lat: z.number().min(KERALA_MAP_BOX.minLat, OUTSIDE_KERALA).max(KERALA_MAP_BOX.maxLat, OUTSIDE_KERALA),
    lng: z.number().min(KERALA_MAP_BOX.minLng, OUTSIDE_KERALA).max(KERALA_MAP_BOX.maxLng, OUTSIDE_KERALA),
  })
  .strict();
