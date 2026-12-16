export const USER_ROLES = {
  SELLER: "SELLER",
  LOCAL_SHOP: "LOCAL_SHOP",
  WHOLESALER: "WHOLESALER",
  INVESTOR: "INVESTOR",
} as const;
export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const ADMIN_ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  VERIFIER: "VERIFIER",
  SUPPORT: "SUPPORT",
} as const;
export type AdminRole = (typeof ADMIN_ROLES)[keyof typeof ADMIN_ROLES];
