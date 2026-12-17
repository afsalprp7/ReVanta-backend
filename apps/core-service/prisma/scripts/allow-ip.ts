/**
 * Emergency command: allow an IP address to use the admin login.
 * Use it when your office/home IP changed and you are locked out of the admin panel.
 *
 *   npm run admin:allow-ip -- 49.37.12.5
 *   npm run admin:allow-ip -- 49.37.12.0/24 "Office"
 *
 * Find your current IP by searching "what is my ip" in Google.
 */
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client";
import { isValidIpOrRange } from "../../src/lib/ip";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const main = async () => {
  const ip = (process.argv[2] ?? "").trim();
  const label = (process.argv[3] ?? "").trim() || "Added by admin:allow-ip";

  if (!isValidIpOrRange(ip)) {
    console.error(`"${ip}" is not a valid IP address or range.`);
    console.error("Example: npm run admin:allow-ip -- 49.37.12.5");
    process.exitCode = 1;
    return;
  }

  const existing = await prisma.adminIpAllowlist.findUnique({ where: { ipOrCidr: ip } });
  if (existing) {
    console.log(`${ip} is already allowed.`);
    return;
  }

  await prisma.adminIpAllowlist.create({ data: { ipOrCidr: ip, label } });
  await prisma.auditLog.create({
    data: { action: "ADMIN_IP_ALLOWED_BY_SCRIPT", targetType: "admin_ip", details: { ip, label } },
  });
  console.log(`✔ ${ip} can now use the admin login.`);
};

main()
  .catch((error) => {
    console.error("Failed:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
