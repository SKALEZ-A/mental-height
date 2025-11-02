export interface PaginationParams {
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalPages: number;
  totalItems: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export function parsePaginationParams(query: any): PaginationParams {
  return {
    page: parseInt(query.page) || 1,
    pageSize: Math.min(parseInt(query.pageSize) || 10, 100),
    sortBy: query.sortBy || 'createdAt',
    sortOrder: query.sortOrder === 'asc' ? 'asc' : 'desc'
  };
}

export function calculatePaginationMeta(
  page: number,
  pageSize: number,
  totalItems: number
): PaginationMeta {
  const totalPages = Math.ceil(totalItems / pageSize);

  return {
    page,
    pageSize,
    totalPages,
    totalItems,
    hasNext: page < totalPages,
    hasPrev: page > 1
  };
}

export function createPaginatedResponse<T>(
  data: T[],
  page: number,
  pageSize: number,
  totalItems: number
): PaginatedResponse<T> {
  return {
    data,
    meta: calculatePaginationMeta(page, pageSize, totalItems)
  };
}

export function getSkipTake(page: number, pageSize: number): { skip: number; take: number } {
  return {
    skip: (page - 1) * pageSize,
    take: pageSize
  };
}

export function validatePaginationParams(params: PaginationParams): void {
  if (params.page && params.page < 1) {
    throw new Error('Page must be greater than 0');
  }

  if (params.pageSize && (params.pageSize < 1 || params.pageSize > 100)) {
    throw new Error('Page size must be between 1 and 100');
  }
}
