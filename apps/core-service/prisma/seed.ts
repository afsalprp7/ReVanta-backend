/**
 * Seeds reference data. Safe to run many times: existing rows are left as they are,
 * so prices/names edited by admins are never overwritten.
 * Run: npm run db:seed   (also runs after `npm run db:reset`)
 *
 * Also creates the first SUPER_ADMIN from SEED_SUPER_ADMIN_* in the env file
 * (only if that admin does not exist yet: a changed password is never overwritten).
 */
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type PlanCode, type Unit } from "../src/generated/prisma/client";
import { hashPassword, MIN_ADMIN_PASSWORD_LENGTH } from "../src/lib/password";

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

/** Creates the first super admin. Nobody can sign up as an admin from the website. */
const seedSuperAdmin = async () => {
  const email = (process.env.SEED_SUPER_ADMIN_EMAIL ?? "").trim().toLowerCase();
  const name = (process.env.SEED_SUPER_ADMIN_NAME ?? "").trim() || "Super Admin";
  const password = process.env.SEED_SUPER_ADMIN_PASSWORD ?? "";

  if (!email) {
    console.log("- Super admin skipped: SEED_SUPER_ADMIN_EMAIL is empty");
    return;
  }

  const existing = await prisma.admin.findUnique({ where: { email } });
  if (existing) {
    console.log(`- Super admin already exists: ${email} (not changed)`);
    return;
  }

  if (password.length < MIN_ADMIN_PASSWORD_LENGTH) {
    throw new Error(`SEED_SUPER_ADMIN_PASSWORD must be at least ${MIN_ADMIN_PASSWORD_LENGTH} characters`);
  }

  const admin = await prisma.admin.create({
    data: { email, name, role: "SUPER_ADMIN", passwordHash: await hashPassword(password) },
  });
  await prisma.auditLog.create({
    data: { adminId: admin.id, action: "ADMIN_CREATED_BY_SEED", targetType: "admin", targetId: admin.id },
  });
  console.log(`✔ Super admin created: ${email}`);
  console.log("  You can now remove SEED_SUPER_ADMIN_PASSWORD from the env file.");
};

/** In development, allow admin login from this computer. Production IPs are added with admin:allow-ip. */
const seedDevAdminIps = async () => {
  if (process.env.NODE_ENV === "production") {
    return;
  }
  for (const ip of ["127.0.0.1", "::1"]) {
    await prisma.adminIpAllowlist.upsert({
      where: { ipOrCidr: ip },
      update: {},
      create: { ipOrCidr: ip, label: "This computer (development)" },
    });
  }
};

const main = async () => {
  await seedCategories(CATEGORIES);
  await seedPlans();
  await seedSuperAdmin();
  await seedDevAdminIps();
  const [categories, plans, admins, ips] = await Promise.all([
    prisma.category.count(),
    prisma.plan.count(),
    prisma.admin.count(),
    prisma.adminIpAllowlist.count(),
  ]);
  console.log(`✔ Seed done: ${categories} categories, ${plans} plans, ${admins} admins, ${ips} allowed admin IPs`);
};

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
