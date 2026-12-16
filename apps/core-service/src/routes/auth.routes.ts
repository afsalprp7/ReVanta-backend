import { Router } from "express";
import { createRateLimiter, validate } from "@revanta/middleware";
import { AuthController } from "../modules/auth/auth.controller";
import { requestOtpSchema, verifyOtpSchema } from "../modules/auth/auth.schema";

const router = Router();

// Per-IP limits on top of the per-email limit (3 codes / 15 min) counted in the DB.
const otpRequestLimiter = createRateLimiter({ windowMs: 60 * 60 * 1000, limit: 10 });
const otpVerifyLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, limit: 20 });

router.post("/otp/request", otpRequestLimiter, validate({ body: requestOtpSchema }), AuthController.requestOtp);
router.post("/otp/verify", otpVerifyLimiter, validate({ body: verifyOtpSchema }), AuthController.verifyOtp);

export default router;
