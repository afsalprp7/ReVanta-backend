import { Router } from "express";
import { CategoryController } from "../modules/category/category.controller";

const router = Router();

router.get("/", CategoryController.list);

export default router;
