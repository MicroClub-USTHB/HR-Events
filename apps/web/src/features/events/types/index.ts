import type { ReactNode } from 'react'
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

// How the events list is shown. It lives in the URL but is not a filter: it never reaches the API or the cache key.
export const EVENTS_VIEWS = ['grid', 'table'] as const
export type EventsView = (typeof EVENTS_VIEWS)[number]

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

// The tabs of the event detail page, in display order. Later features (forms, responses, ...) each add theirs.
export const EVENT_TABS = [
  'overview',
  'people',
  'teams',
  'workflows',
  'forms',
  'emails',
  'workflows',
  'discord',
] as const
export type EventTab = (typeof EVENT_TABS)[number]

// A tab other than the overview shows another feature's screen. A feature never imports another,
// so the route builds that screen and hands it to the page; a tab without one is not shown.
export interface EventTabPanel {
  /** The tab's screen. */
  render: (event: HrEvent) => ReactNode
  /** Shown after the tab's name, such as a count; may render nothing while it loads. */
  badge?: (event: HrEvent) => ReactNode
  /** A short section at the end of the overview, such as a summary; `openTab` switches to this tab. */
  overview?: (event: HrEvent, openTab: () => void) => ReactNode
}

export type EventTabPanels = Partial<
  Record<Exclude<EventTab, 'overview'>, EventTabPanel>
>
