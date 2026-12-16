import { Router } from "express";
import { validate } from "@revanta/middleware";
import { authenticate } from "../middleware/auth";
import { UserController } from "../modules/user/user.controller";
import { onboardingSchema } from "../modules/user/user.schema";

const router = Router();

router.patch("/me/onboarding", authenticate, validate({ body: onboardingSchema }), UserController.onboarding);

export default router;
