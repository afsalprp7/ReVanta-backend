import type { Response } from "express";
import type { PaginatedResponse, PaginationMeta, SuccessResponse } from "./types";

export const sendSuccess = <T>(
  res: Response,
  message = "Success",
  data?: T,
  statusCode = 200,
  meta?: Record<string, unknown>,
): Response<SuccessResponse<T>> =>
  res.status(statusCode).json({
    success: true,
    message,
    ...(data !== undefined && { data }),
    ...(meta && { meta }),
  });

export const sendPaginatedSuccess = <T>(
  res: Response,
  data: T[],
  pagination: PaginationMeta,
  message = "Success",
  meta?: Record<string, unknown>,
): Response<PaginatedResponse<T>> =>
  res.status(200).json({
    success: true,
    message,
    data,
    pagination,
    ...(meta && { meta }),
  });
