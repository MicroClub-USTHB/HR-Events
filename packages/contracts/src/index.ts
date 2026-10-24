// Keep this package dependency-free: wire types and constants only.
export interface ApiResponse<T> {
  data: T
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
}

export * from './auth.js'
export * from './events.js'
export * from './workflows.js'
export * from './email.js'
