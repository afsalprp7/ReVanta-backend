import { Router } from "express";
import { COOKIES } from "@revanta/constants";
import { createRateLimiter, validate } from "@revanta/middleware";
import { authenticate } from "../middleware/auth";
import { AuthController } from "../modules/auth/auth.controller";
import { requestOtpSchema, verifyOtpSchema } from "../modules/auth/auth.schema";

const router = Router();

// Per-IP limits on top of the per-email limit (3 codes / 15 min) counted in the DB.
const otpRequestLimiter = createRateLimiter({ windowMs: 60 * 60 * 1000, limit: 10 });
const otpVerifyLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, limit: 20 });
// Normal use is ~4 refreshes/hour per tab; this only stops abuse.
// Visitors who are not logged in have no refresh cookie: we don't count those calls,
// because many phones in Kerala share one IP address and they would block each other.
const refreshLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  skip: (req) => !req.cookies?.[COOKIES.REFRESH],
});

router.post("/otp/request", otpRequestLimiter, validate({ body: requestOtpSchema }), AuthController.requestOtp);
router.post("/otp/verify", otpVerifyLimiter, validate({ body: verifyOtpSchema }), AuthController.verifyOtp);
router.post("/refresh", refreshLimiter, AuthController.refresh);
router.post("/logout", AuthController.logout);
router.post("/logout-all", authenticate, AuthController.logoutAll);
router.get("/me", authenticate, AuthController.me);

export default router;
