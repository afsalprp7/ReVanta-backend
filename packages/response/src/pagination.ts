import type { PaginationMeta } from "./types";

export interface PaginationInput {
  page?: number | string;
  limit?: number | string;
}

export const getPagination = (input: PaginationInput = {}) => {
  const page = Math.max(Number(input.page) || 1, 1);
  const limit = Math.min(Math.max(Number(input.limit) || 20, 1), 100);
  return { page, limit, skip: (page - 1) * limit };
};

export const getPaginationMeta = (page: number, limit: number, total: number): PaginationMeta => {
  const totalPages = Math.ceil(total / limit);
  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  };
};
