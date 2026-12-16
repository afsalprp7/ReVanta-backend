/**
 * Seeds reference data. Safe to run many times: existing rows are left as they are,
 * so prices/names edited by admins are never overwritten.
 * Run: npm run db:seed   (also runs after `npm run db:reset`)
 *
 * The first SUPER_ADMIN is added in Step 2 (auth).
 */
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type PlanCode, type Unit } from "../src/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

interface CategorySeed {
  slug: string;
  nameEn: string;
  nameMl: string;
  unit?: Unit;
  children?: CategorySeed[];
}

const CATEGORIES: CategorySeed[] = [
  { slug: "iron", nameEn: "Iron", nameMl: "ഇരുമ്പ്" },
  { slug: "steel", nameEn: "Steel", nameMl: "സ്റ്റീൽ" },
  { slug: "copper", nameEn: "Copper", nameMl: "ചെമ്പ്" },
  { slug: "brass", nameEn: "Brass", nameMl: "പിച്ചള" },
  { slug: "aluminium", nameEn: "Aluminium", nameMl: "അലുമിനിയം" },
  {
    slug: "paper",
    nameEn: "Paper",
    nameMl: "പേപ്പർ",
    children: [
      { slug: "newspaper", nameEn: "Newspaper", nameMl: "പത്രം" },
      { slug: "cardboard", nameEn: "Cardboard", nameMl: "കാർഡ്ബോർഡ്" },
      { slug: "books", nameEn: "Books & notebooks", nameMl: "പുസ്തകങ്ങൾ" },
    ],
  },
  { slug: "plastic", nameEn: "Plastic", nameMl: "പ്ലാസ്റ്റിക്" },
  { slug: "glass", nameEn: "Glass bottles", nameMl: "ഗ്ലാസ് കുപ്പി" },
  { slug: "e-waste", nameEn: "E-waste", nameMl: "ഇ-മാലിന്യം" },
  { slug: "batteries", nameEn: "Batteries", nameMl: "ബാറ്ററി" },
  { slug: "appliances", nameEn: "Old appliances", nameMl: "പഴയ ഉപകരണങ്ങൾ", unit: "ITEM" },
  { slug: "vehicles", nameEn: "Old vehicles", nameMl: "പഴയ വാഹനങ്ങൾ", unit: "ITEM" },
];

const PLANS: { code: PlanCode; name: string; pricePaise: number; active: boolean; features: object }[] = [
  { code: "TRIAL", name: "Free Trial", pricePaise: 0, active: true, features: { trialDays: 60, sameAs: "BASIC" } },
  { code: "BASIC", name: "Basic", pricePaise: 399_00, active: true, features: { seeListings: true, sendOffers: true, verifiedBadge: true } },
  {
    code: "PRO",
    name: "Pro",
    pricePaise: 1_199_00,
    active: true,
    features: { seeListings: true, sendOffers: true, verifiedBadge: true, topOfSearch: true, auctions: true, profileStats: true, sellBulkLots: true, investorConnect: true },
  },
  // Phase 2 — created inactive so it can't be bought yet.
  { code: "WHOLESALE", name: "Wholesale", pricePaise: 3_999_00, active: false, features: { bulkMarket: true, crossDistrict: true, priorityAlerts: true, investorConnect: true } },
];

const seedCategories = async (items: CategorySeed[], parentId: string | null = null) => {
  for (const [index, { children, ...c }] of items.entries()) {
    const row = await prisma.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: { ...c, unit: c.unit ?? "KG", parentId, sortOrder: index },
    });
    if (children) await seedCategories(children, row.id);
  }
};

const seedPlans = async () => {
  for (const plan of PLANS) {
    await prisma.plan.upsert({ where: { code: plan.code }, update: {}, create: plan });
  }
};

const main = async () => {
  await seedCategories(CATEGORIES);
  await seedPlans();
  const [categories, plans] = await Promise.all([prisma.category.count(), prisma.plan.count()]);
  console.log(`✔ Seed done: ${categories} categories, ${plans} plans`);
};

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
