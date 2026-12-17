import { BlockList, isIP } from "node:net";
import type { RequestHandler } from "express";
import { COOKIES, type AdminRole } from "@revanta/constants";
import { AppError, ERROR_CODES } from "@revanta/errors";
import { logger } from "@revanta/logger";
import { prisma } from "../config/database";
import { cleanIp } from "../lib/ip";
import { findAdminBySession } from "../modules/admin-auth/admin-session";

// ---------- 1. IP check ----------

// The allowed IPs are read from the database at most every 30 seconds (not on every request).
const IP_LIST_CACHE_MS = 30_000;
let allowedIps: BlockList | null = null;
let allowedIpsLoadedAt = 0;

async function loadAllowedIps(): Promise<BlockList> {
  const isFresh = allowedIps && Date.now() - allowedIpsLoadedAt < IP_LIST_CACHE_MS;
  if (allowedIps && isFresh) {
    return allowedIps;
  }

  const rows = await prisma.adminIpAllowlist.findMany({ select: { ipOrCidr: true } });
  const list = new BlockList(); // Node's IP matcher. We use it as an "allow" list.
  for (const row of rows) {
    const [address, prefix] = row.ipOrCidr.split("/");
    if (!address) {
      continue;
    }
    const type = isIP(address) === 6 ? "ipv6" : "ipv4";
    if (prefix === undefined) {
      list.addAddress(address, type);
    } else {
      list.addSubnet(address, Number(prefix), type);
    }
  }

  allowedIps = list;
  allowedIpsLoadedAt = Date.now();
  return list;
}

/** Call this after the IP list is edited, so the change applies immediately. */
export function forgetAllowedIps(): void {
  allowedIps = null;
}

/** Blocks every /admin request that does not come from an allowed IP address. */
export const adminIpCheck: RequestHandler = async (req, _res, next) => {
  const ip = cleanIp(req.ip ?? "");
  const version = isIP(ip);
  const list = await loadAllowedIps();

  const allowed = version !== 0 && list.check(ip, version === 6 ? "ipv6" : "ipv4");
  if (!allowed) {
    logger.warn({ ip, url: req.originalUrl }, "Admin request blocked: IP not allowed");
    return next(new AppError(ERROR_CODES.IP_NOT_ALLOWED));
  }
  next();
};

// ---------- 2. Logged-in admin ----------

/** Requires a valid admin session cookie. Puts the admin on req.admin. */
export const adminOnly: RequestHandler = async (req, _res, next) => {
  const sessionKey: unknown = req.cookies?.[COOKIES.ADMIN];
  if (typeof sessionKey !== "string" || !sessionKey) {
    return next(new AppError(ERROR_CODES.UNAUTHORIZED));
  }

  const admin = await findAdminBySession(sessionKey);
  if (!admin) {
    return next(new AppError(ERROR_CODES.UNAUTHORIZED));
  }

  req.admin = { id: admin.id, email: admin.email, name: admin.name, role: admin.role };
  next();
};

// ---------- 3. Admin role ----------

/** Allows only admins with one of these roles. Use after adminOnly. */
export function adminRole(...roles: AdminRole[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.admin) {
      return next(new AppError(ERROR_CODES.UNAUTHORIZED));
    }
    if (!roles.includes(req.admin.role)) {
      return next(new AppError(ERROR_CODES.FORBIDDEN));
    }
    next();
  };
}
