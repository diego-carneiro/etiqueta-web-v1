export interface PaginatedResponse<T> {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  data: T[];
}

/**
 * O backend devolve no máximo 100 registros por página. Tamanhos usados no
 * front: 5, 10, 50 ou 100. Para contar, use os endpoints de resumo
 * (`/labels/total`, `/payments/summary`...), nunca uma página grande.
 */
export const PAGE_SIZES = [5, 10, 50, 100] as const;
export const MAX_PAGE_SIZE = 100;

export const clampPageSize = (pageSize: number) =>
  Math.min(Math.max(1, Math.trunc(pageSize) || 10), MAX_PAGE_SIZE);
