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
export * from './discord.js'
export * from './person-types.js'
export * from './persons.js'
export * from './email-templates.js'
export * from './email-sends.js'
export * from './teams.js'
export * from './staff.js'
export * from './workflows.js'
export * from './forms.js'
export * from './checkin.js'
export * from './submissions.js'
export * from './review.js'
