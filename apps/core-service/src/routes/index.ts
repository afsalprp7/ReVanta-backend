import { Router } from "express";
import adminRoutes from "./admin.routes";
import authRoutes from "./auth.routes";
import categoryRoutes from "./category.routes";
import healthRoutes from "./health.routes";
import shopRoutes from "./shop.routes";
import userRoutes from "./user.routes";

const router = Router();

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/categories", categoryRoutes);
router.use("/shops", shopRoutes);
router.use("/admin", adminRoutes);

export default router;
