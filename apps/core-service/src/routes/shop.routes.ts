import { Router } from "express";
import { validate } from "@revanta/middleware";
import { UserRole } from "../generated/prisma/client";
import { authenticate, requireRole } from "../middleware/auth";
import { ShopController } from "../modules/shop/shop.controller";
import { createShopSchema, updateShopSchema } from "../modules/shop/shop.schema";

const router = Router();

// Only logged-in shop accounts (local shops and wholesalers).
const shopOwnersOnly = [authenticate, requireRole(UserRole.LOCAL_SHOP, UserRole.WHOLESALER)];

router.post("/", ...shopOwnersOnly, validate({ body: createShopSchema }), ShopController.create);
router.get("/me", ...shopOwnersOnly, ShopController.getMine);
router.patch("/me", ...shopOwnersOnly, validate({ body: updateShopSchema }), ShopController.updateMine);

export default router;
