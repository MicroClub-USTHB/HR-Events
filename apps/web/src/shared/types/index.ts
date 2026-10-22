export type { ApiResponse, PaginatedResponse } from '@hr-event/contracts'

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public body?: unknown,
  ) {
    super(message)
  }
}
