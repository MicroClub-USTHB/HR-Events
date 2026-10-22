import type { ApiResponse, PaginatedResponse } from '@hr-event/contracts';

export type IResponseReturn<T> = ApiResponse<T>;

export type IResponsePaginationReturn<T> = PaginatedResponse<T>;
