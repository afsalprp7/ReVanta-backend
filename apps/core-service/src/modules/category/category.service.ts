import { prisma } from "../../config/database";
import type { Unit } from "../../generated/prisma/client";

/** One material, e.g. { slug: "copper", nameEn: "Copper", nameMl: "ചെമ്പ്", unit: "KG" }. */
export interface Material {
  id: string;
  slug: string;
  nameEn: string;
  nameMl: string;
  /** How it is priced: per KG, per ITEM (e.g. an old fridge) or per TONNE. */
  unit: Unit;
  /** Smaller kinds, e.g. Paper -> Newspaper, Cardboard. Empty for most. */
  children: Material[];
}

/** All active materials, as a list of main materials with their smaller kinds inside. */
export const listCategories = async (): Promise<Material[]> => {
  const rows = await prisma.category.findMany({
    where: { active: true },
    orderBy: { sortOrder: "asc" },
    select: { id: true, slug: true, nameEn: true, nameMl: true, unit: true, parentId: true },
  });

  // First the main materials, then put each smaller kind under its main material.
  const main = rows.filter((row) => row.parentId === null);
  return main.map((parent) => ({
    id: parent.id,
    slug: parent.slug,
    nameEn: parent.nameEn,
    nameMl: parent.nameMl,
    unit: parent.unit,
    children: rows
      .filter((row) => row.parentId === parent.id)
      .map((child) => ({
        id: child.id,
        slug: child.slug,
        nameEn: child.nameEn,
        nameMl: child.nameMl,
        unit: child.unit,
        children: [],
      })),
  }));
};
