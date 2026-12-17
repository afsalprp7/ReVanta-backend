import { Router } from "express";
import { createRateLimiter, validate } from "@revanta/middleware";
import { adminIpCheck, adminOnly } from "../middleware/admin";
import { AdminAuthController } from "../modules/admin-auth/admin-auth.controller";
import { adminLoginSchema, adminVerifySchema } from "../modules/admin-auth/admin-auth.schema";

const router = Router();

// Every /admin route: allowed IPs only. This runs before anything else.
router.use(adminIpCheck);

// Extra per-IP limits on login (the account lock after 5 wrong passwords is separate).
const loginLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, limit: 10 });
const verifyLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, limit: 20 });

router.post("/auth/login", loginLimiter, validate({ body: adminLoginSchema }), AdminAuthController.login);
router.post("/auth/verify-otp", verifyLimiter, validate({ body: adminVerifySchema }), AdminAuthController.verifyOtp);
router.get("/auth/me", adminOnly, AdminAuthController.me);
router.post("/auth/logout", adminOnly, AdminAuthController.logout);

// Later: admin panel routes, e.g.
// router.get("/users", adminOnly, adminRole("SUPER_ADMIN", "VERIFIER"), ...);

export default router;
