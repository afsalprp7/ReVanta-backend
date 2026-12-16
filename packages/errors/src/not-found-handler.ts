import type { RequestHandler } from "express";
import { sendError } from "@revanta/response";

export const notFoundHandler: RequestHandler = (_req, res) => {
  sendError(res, "The requested resource was not found.", 404, "ROUTE_NOT_FOUND");
};
