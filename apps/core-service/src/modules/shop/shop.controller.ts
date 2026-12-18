import type { RequestHandler } from "express";
import { AppError, ERROR_CODES } from "@revanta/errors";
import { sendSuccess } from "@revanta/response";
import { createShop, getMyShop, updateMyShop } from "./shop.service";
import type { CreateShopInput, UpdateShopInput } from "./shop.schema";

export const ShopController = {
  /** POST /shops: set up my shop. */
  create: (async (req, res) => {
    if (!req.user) throw new AppError(ERROR_CODES.UNAUTHORIZED);
    const shop = await createShop(req.user.id, req.body as CreateShopInput);
    sendSuccess(res, "Shop created. Our team will check it soon.", { shop }, 201);
  }) satisfies RequestHandler,

  /** GET /shops/me: my shop. */
  getMine: (async (req, res) => {
    if (!req.user) throw new AppError(ERROR_CODES.UNAUTHORIZED);
    const shop = await getMyShop(req.user.id);
    sendSuccess(res, "My shop", { shop });
  }) satisfies RequestHandler,

  /** PATCH /shops/me: change my shop. */
  updateMine: (async (req, res) => {
    if (!req.user) throw new AppError(ERROR_CODES.UNAUTHORIZED);
    const shop = await updateMyShop(req.user.id, req.body as UpdateShopInput);
    sendSuccess(res, "Shop saved", { shop });
  }) satisfies RequestHandler,
};
