import { AppError, ERROR_CODES } from "@revanta/errors";
import { newId } from "@revanta/utils";
import { prisma } from "../../config/database";
import { ShopType, UserRole, type Unit } from "../../generated/prisma/client";
import { getMe } from "../auth/auth.service";
import type { CreateShopInput, ShopMaterialInput, UpdateShopInput } from "./shop.schema";

/** What the owner sees about their shop. */
export interface MyShop {
  id: string;
  type: ShopType;
  name: string;
  address: string;
  district: string;
  location: { lat: number; lng: number };
  placeName: string | null;
  serviceRadiusKm: number;
  hasVehicle: boolean;
  showPhone: boolean;
  /** false until our team has checked the shop. The public only sees verified shops. */
  verified: boolean;
  createdAt: Date;
  materials: {
    categoryId: string;
    slug: string;
    nameEn: string;
    nameMl: string;
    unit: Unit;
    /** ₹ per unit, or null = "ask the shop". */
    pricePerUnit: number | null;
  }[];
}

/** The shop type comes from the account: "I run a shop" -> LOCAL_SHOP, "I'm a wholesaler" -> WHOLESALER. */
function shopTypeForRoles(roles: UserRole[]): ShopType {
  if (roles.includes(UserRole.WHOLESALER)) {
    return ShopType.WHOLESALER;
  }
  if (roles.includes(UserRole.LOCAL_SHOP)) {
    return ShopType.LOCAL_SHOP;
  }
  throw new AppError(ERROR_CODES.FORBIDDEN, "Only shop accounts can set up a shop");
}

/**
 * Checks that every material exists and is active, and returns how each is priced (KG / ITEM / TONNE).
 * The unit always comes from the material, not from the shop.
 */
async function getMaterialUnits(materials: ShopMaterialInput[]): Promise<Map<string, Unit>> {
  const ids = materials.map((m) => m.categoryId);
  const found = await prisma.category.findMany({
    where: { id: { in: ids }, active: true },
    select: { id: true, unit: true },
  });
  if (found.length !== ids.length) {
    throw new AppError(ERROR_CODES.BAD_REQUEST, "Unknown material");
  }
  return new Map(found.map((c) => [c.id, c.unit]));
}

/** Rows for the shop_materials table. Prices are rounded to paise (2 decimals). */
function materialRows(shopId: string, materials: ShopMaterialInput[], units: Map<string, Unit>) {
  return materials.map((m) => ({
    shopId,
    categoryId: m.categoryId,
    pricePerUnit: m.pricePerUnit === undefined || m.pricePerUnit === null ? null : Math.round(m.pricePerUnit * 100) / 100,
    unit: units.get(m.categoryId) ?? "KG",
  }));
}

/** True if the database refused a second shop for the same owner (two quick clicks). */
function isDuplicateShopError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return message.includes("shops_owner_id_key") || message.includes("23505");
}

/** POST /shops: set up my shop. One shop per person; it starts as not verified. */
export const createShop = async (userId: string, input: CreateShopInput): Promise<MyShop> => {
  const { user } = await getMe(userId); // also stops suspended accounts
  const type = shopTypeForRoles(user.roles); // roles from the database, not only the login token

  const existing = await prisma.shop.findUnique({ where: { ownerId: userId }, select: { id: true } });
  if (existing) {
    throw new AppError(ERROR_CODES.CONFLICT, "You already have a shop");
  }

  const units = await getMaterialUnits(input.materials);
  const shopId = newId();
  const { lat, lng } = input.location;

  try {
    // Both saves happen together: if one fails, nothing is saved.
    await prisma.$transaction(async (tx) => {
      // Plain SQL, because Prisma can't write the map column. PostGIS takes longitude first.
      await tx.$executeRaw`
        INSERT INTO shops (id, owner_id, type, name, address, district, location, place_name,
                           service_radius_km, has_vehicle, show_phone, updated_at)
        VALUES (${shopId}::uuid, ${userId}::uuid, ${type}::"ShopType", ${input.name}, ${input.address}, ${input.district},
                ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography, ${input.placeName ?? null},
                ${input.serviceRadiusKm}, ${input.hasVehicle}, ${input.showPhone}, NOW())
      `;
      await tx.shopMaterial.createMany({ data: materialRows(shopId, input.materials, units) });
    });
  } catch (error) {
    if (isDuplicateShopError(error)) {
      throw new AppError(ERROR_CODES.CONFLICT, "You already have a shop");
    }
    throw error;
  }

  return getMyShop(userId);
};

/** GET /shops/me: my shop with its materials and prices. */
export const getMyShop = async (userId: string): Promise<MyShop> => {
  await getMe(userId); // stops suspended accounts

  const rows = await prisma.$queryRaw<
    {
      id: string;
      type: ShopType;
      name: string;
      address: string;
      district: string;
      placeName: string | null;
      lat: number;
      lng: number;
      serviceRadiusKm: number;
      hasVehicle: boolean;
      showPhone: boolean;
      verified: boolean;
      createdAt: Date;
    }[]
  >`
    SELECT id, type, name, address, district,
           place_name AS "placeName",
           ST_Y(location::geometry) AS lat,
           ST_X(location::geometry) AS lng,
           service_radius_km AS "serviceRadiusKm",
           has_vehicle AS "hasVehicle",
           show_phone AS "showPhone",
           verified,
           created_at AS "createdAt"
    FROM shops
    WHERE owner_id = ${userId}::uuid
  `;
  const shop = rows[0];
  if (!shop) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "You have not set up a shop yet");
  }

  const materials = await prisma.shopMaterial.findMany({
    where: { shopId: shop.id },
    orderBy: { category: { sortOrder: "asc" } },
    select: {
      categoryId: true,
      unit: true,
      pricePerUnit: true,
      category: { select: { slug: true, nameEn: true, nameMl: true } },
    },
  });

  const { lat, lng, ...rest } = shop;
  return {
    ...rest,
    location: { lat, lng },
    materials: materials.map((m) => ({
      categoryId: m.categoryId,
      slug: m.category.slug,
      nameEn: m.category.nameEn,
      nameMl: m.category.nameMl,
      unit: m.unit,
      pricePerUnit: m.pricePerUnit === null ? null : Number(m.pricePerUnit),
    })),
  };
};

/**
 * PATCH /shops/me: change my shop.
 *
 * Important: if a verified shop changes its name, address, district or location,
 * it goes back to "not verified" until our team checks it again.
 * (Otherwise a checked shop could quietly turn into a different shop.)
 * Prices, materials, distance, vehicle and phone settings can change freely.
 */
export const updateMyShop = async (userId: string, input: UpdateShopInput): Promise<MyShop> => {
  await getMe(userId); // stops suspended accounts

  const shop = await prisma.shop.findUnique({
    where: { ownerId: userId },
    select: { id: true, verified: true, name: true, address: true, district: true },
  });
  if (!shop) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "You have not set up a shop yet");
  }

  const units = input.materials ? await getMaterialUnits(input.materials) : null;

  const nameChanged = input.name !== undefined && input.name !== shop.name;
  const addressChanged = input.address !== undefined && input.address !== shop.address;
  const districtChanged = input.district !== undefined && input.district !== shop.district;
  const locationChanged = input.location !== undefined;
  const needsNewCheck = shop.verified && (nameChanged || addressChanged || districtChanged || locationChanged);

  // All saves happen together: if one fails, nothing is saved.
  await prisma.$transaction(async (tx) => {
    // 1. Normal fields (only the ones that were sent)
    await tx.shop.update({
      where: { id: shop.id },
      data: {
        name: input.name,
        address: input.address,
        district: input.district,
        serviceRadiusKm: input.serviceRadiusKm,
        hasVehicle: input.hasVehicle,
        showPhone: input.showPhone,
        ...(needsNewCheck && { verified: false, verifiedById: null, verifiedAt: null }),
      },
    });

    // 2. Map location + its place name (a new location always replaces the old name)
    if (input.location) {
      const { lat, lng } = input.location;
      await tx.$executeRaw`
        UPDATE shops
        SET location = ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
            place_name = ${input.placeName ?? null}
        WHERE id = ${shop.id}::uuid
      `;
    }

    // 3. Materials: the new list replaces the old one
    if (input.materials && units) {
      await tx.shopMaterial.deleteMany({ where: { shopId: shop.id } });
      await tx.shopMaterial.createMany({ data: materialRows(shop.id, input.materials, units) });
    }
  });

  return getMyShop(userId);
};
