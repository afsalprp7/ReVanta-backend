import { AppError, ERROR_CODES } from "@revanta/errors";
import { prisma } from "../../config/database";
import { AccountStatus, UserRole } from "../../generated/prisma/client";
import { getMe } from "../auth/auth.service";
import type { OnboardingInput, OnboardingIntent, ProfileInput } from "./user.schema";

/**
 * Everyone keeps SELLER (anyone can sell scrap). A shop role says "this account runs a shop";
 * the shop itself is created and verified by our team in a later step, and buying features
 * check that verification, not just the role.
 */
const ROLES_FOR_INTENT: Record<OnboardingIntent, UserRole[]> = {
  SELL: [UserRole.SELLER],
  LOCAL_SHOP: [UserRole.SELLER, UserRole.LOCAL_SHOP],
  WHOLESALER: [UserRole.SELLER, UserRole.WHOLESALER],
};

/**
 * The one-time welcome screen. Only works while the user has no name yet, so it cannot be
 * used later to hand yourself a different role (changing roles gets its own reviewed flow).
 */
export const completeOnboarding = async (userId: string, { name, intent }: OnboardingInput) => {
  // Conditional update in one statement: two quick submits cannot both succeed.
  const updated = await prisma.user.updateMany({
    where: { id: userId, name: null, status: AccountStatus.ACTIVE },
    data: { name, roles: ROLES_FOR_INTENT[intent] },
  });

  if (updated.count === 0) {
    // Either already onboarded, suspended, or gone. getMe throws the right error for the last two.
    await getMe(userId);
    throw new AppError(ERROR_CODES.CONFLICT, "Welcome step already completed");
  }

  return getMe(userId);
};

/** What the profile page shows. location is null until the user picks a point on the map. */
export interface Profile {
  phone: string | null;
  whatsappEnabled: boolean;
  district: string | null;
  location: { lat: number; lng: number } | null;
  /** e.g. "Pattambi, Palakkad". null if not known. */
  placeName: string | null;
}

/** Reads the profile. The map point is stored in a PostGIS column, so it is read with plain SQL. */
export const getProfile = async (userId: string): Promise<Profile> => {
  await getMe(userId); // throws if the account is gone or suspended

  const rows = await prisma.$queryRaw<
    {
      phone: string | null;
      whatsappEnabled: boolean;
      district: string | null;
      placeName: string | null;
      lat: number | null;
      lng: number | null;
    }[]
  >`
    SELECT phone,
           whatsapp_enabled AS "whatsappEnabled",
           district,
           place_name AS "placeName",
           ST_Y(location::geometry) AS lat,
           ST_X(location::geometry) AS lng
    FROM users
    WHERE id = ${userId}::uuid
  `;
  const row = rows[0];
  if (!row) throw new AppError(ERROR_CODES.UNAUTHORIZED);

  return {
    phone: row.phone,
    whatsappEnabled: row.whatsappEnabled,
    district: row.district,
    location: row.lat !== null && row.lng !== null ? { lat: row.lat, lng: row.lng } : null,
    placeName: row.placeName,
  };
};

/** Saves only the fields that were sent, then returns the full profile. */
export const updateProfile = async (userId: string, input: ProfileInput): Promise<Profile> => {
  await getMe(userId); // throws if the account is gone or suspended

  // Both saves happen together: if one fails, nothing is saved.
  await prisma.$transaction(async (tx) => {
    // 1. Normal fields
    await tx.user.update({
      where: { id: userId },
      data: { phone: input.phone, whatsappEnabled: input.whatsappEnabled, district: input.district },
    });

    // 2. The map point and its place name (only if a location was sent).
    //    A new location always replaces the old place name (or clears it if no name was sent),
    //    so the name never belongs to a different place.
    //    Note: PostGIS takes longitude first, then latitude.
    if (input.location === null) {
      await tx.$executeRaw`UPDATE users SET location = NULL, place_name = NULL WHERE id = ${userId}::uuid`;
    } else if (input.location) {
      const { lat, lng } = input.location;
      const name = input.placeName ?? null;
      await tx.$executeRaw`
        UPDATE users
        SET location = ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
            place_name = ${name}
        WHERE id = ${userId}::uuid
      `;
    }
  });

  return getProfile(userId);
};
