import { AppError, ERROR_CODES } from "@revanta/errors";
import { prisma } from "../../config/database";
import { AccountStatus, UserRole } from "../../generated/prisma/client";
import { getMe } from "../auth/auth.service";
import type { OnboardingInput, OnboardingIntent } from "./user.schema";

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
