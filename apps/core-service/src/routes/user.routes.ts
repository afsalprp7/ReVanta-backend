import { Router } from "express";
import { validate } from "@revanta/middleware";
import { authenticate } from "../middleware/auth";
import { UserController } from "../modules/user/user.controller";
import { onboardingSchema, profileSchema } from "../modules/user/user.schema";

const router = Router();

router.patch("/me/onboarding", authenticate, validate({ body: onboardingSchema }), UserController.onboarding);
router.get("/me/profile", authenticate, UserController.getProfile);
router.patch("/me/profile", authenticate, validate({ body: profileSchema }), UserController.updateProfile);

export default router;
