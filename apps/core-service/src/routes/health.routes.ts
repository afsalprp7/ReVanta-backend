import { Router } from "express";
import { HealthController } from "../modules/health/health.controller";

const router = Router();

router.get("/", HealthController.check);

export default router;
