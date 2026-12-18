import type { RequestHandler } from "express";
import { sendSuccess } from "@revanta/response";
import { listCategories } from "./category.service";

export const CategoryController = {
  /** GET /categories: the materials people can sell and shops can buy. Public. */
  list: (async (_req, res) => {
    const categories = await listCategories();
    // The list rarely changes: browsers may keep it for 5 minutes.
    res.set("Cache-Control", "public, max-age=300");
    sendSuccess(res, "Categories", { categories });
  }) satisfies RequestHandler,
};
