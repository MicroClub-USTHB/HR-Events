import type { CreateEventDto } from '@hr-event/contracts'

// UI shape: camelCase, real Dates. The wire shape (EventDto) lives in @hr-event/contracts.
export interface HrEvent {
  id: string
  name: string
  startsAt: Date
  endsAt: Date
  location: string
  description: string
  phaseId: string | null
  createdBy: string | null
  archivedAt: string | null
  archived: boolean
}

export interface CreateEventInput {
  name: string
  startsAt: Date
  endsAt: Date
  location: string
  description: string
  phaseId?: string
}

// An edit sends only the fields that changed. phaseId can be changed but not cleared (the API takes no null).
export type UpdateEventInput = Partial<CreateEventInput>

// Optional filters are left out when unset, so "no search" always shares one cache entry.
export interface EventFilters {
  page: number
  pageSize: number
  includeArchived: boolean
  search?: string
  phaseId?: string
}

// A failed call put into words: `message` for an alert, `fields` for messages under form fields (by field name).
export interface EventError {
  message: string
  fields: Partial<Record<string, string>>
}

// One entry of the club-wide phase list (S3); position orders the list from 1.
export interface EventPhase {
  id: string
  name: string
  position: number
}

export type { CreateEventDto }

// The tabs of the event detail page, in display order. Later features (forms, responses, ...) each add theirs.
export const EVENT_TABS = ['overview'] as const
export type EventTab = (typeof EVENT_TABS)[number]
