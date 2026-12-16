import { Router } from "express";
import healthRoutes from "./health.routes";

const router = Router();

router.use("/health", healthRoutes);
// Step 2+: router.use("/auth", authRoutes); router.use("/admin", adminRoutes); ...

export default router;
