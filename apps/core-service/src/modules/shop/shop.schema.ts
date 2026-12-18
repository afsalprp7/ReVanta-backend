import { z } from "zod";
import { keralaDistrict, keralaPoint, placeName, safeText } from "../../lib/fields";

/** Highest price a shop can enter for one unit (₹). Stops typing mistakes like 1500000. */
const MAX_PRICE = 100000;

/** One material the shop buys, with its price (optional: "call for price"). */
const shopMaterial = z
  .object({
    categoryId: z.uuid("Unknown material"),
    pricePerUnit: z.number().min(0, "Price can't be negative").max(MAX_PRICE, "Price is too high").nullable().optional(),
  })
  .strict();

/** 1 to 30 materials, each only once. */
const shopMaterials = z
  .array(shopMaterial)
  .min(1, "Choose at least one material you buy")
  .max(30, "Too many materials")
  .refine((list) => new Set(list.map((m) => m.categoryId)).size === list.length, "Each material can be added only once");

const shopName = safeText("Shop name", 2, 80);
const shopAddress = safeText("Address", 5, 200);
const serviceRadiusKm = z.int("Enter whole kilometres").min(1, "At least 1 km").max(50, "At most 50 km");

/** POST /shops: set up my shop. */
export const createShopSchema = z
  .object({
    name: shopName,
    address: shopAddress,
    district: keralaDistrict,
    location: keralaPoint,
    placeName: placeName.optional(),
    serviceRadiusKm: serviceRadiusKm.default(10),
    hasVehicle: z.boolean().default(false),
    showPhone: z.boolean().default(true),
    materials: shopMaterials,
  })
  .strict();

/**
 * PATCH /shops/me: change my shop. Send only what you want to change.
 * materials replaces the whole list. placeName only together with location.
 */
export const updateShopSchema = z
  .object({
    name: shopName.optional(),
    address: shopAddress.optional(),
    district: keralaDistrict.optional(),
    location: keralaPoint.optional(),
    placeName: placeName.optional(),
    serviceRadiusKm: serviceRadiusKm.optional(),
    hasVehicle: z.boolean().optional(),
    showPhone: z.boolean().optional(),
    materials: shopMaterials.optional(),
  })
  .strict()
  .refine((body) => Object.keys(body).length > 0, "Nothing to update")
  .refine((body) => body.placeName === undefined || body.location !== undefined, {
    message: "Send placeName together with location",
    path: ["placeName"],
  });

export type CreateShopInput = z.infer<typeof createShopSchema>;
export type UpdateShopInput = z.infer<typeof updateShopSchema>;
export type ShopMaterialInput = z.infer<typeof shopMaterial>;
