import type { CreateEventDto, RegistrationStatus } from '@hr-event/contracts'

// UI shape: camelCase, real Dates. The wire shape (EventDto) lives in @hr-event/contracts.
export interface HrEvent {
  id: string
  name: string
  startsAt: Date
  endsAt: Date
  location: string
  description: string
  isTeamBased: boolean
  discordInviteUrl: string | null
  registrationStatus: RegistrationStatus
  archivedAt: string | null
  archived: boolean
}

export interface CreateEventInput {
  name: string
  startsAt: Date
  endsAt: Date
  location: string
  description: string
  isTeamBased: boolean
}

export interface EventFilters {
  page: number
  pageSize: number
  includeArchived: boolean
}

export type { CreateEventDto }
