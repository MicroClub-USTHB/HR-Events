import type { DeliveryFilters, SendStatus, TemplateKind } from '../types'

// The template list is read whole: the shared defaults alone, or the defaults plus one event's overrides.
export const emailTemplatesKeys = {
  all: ['email-templates'] as const,
  lists: () => [...emailTemplatesKeys.all, 'list'] as const,
  /** null for the shared defaults only. */
  list: (eventId: string | null) =>
    [...emailTemplatesKeys.lists(), { eventId }] as const,
}

// The deliveries of an event: a page of one kind (optionally one status), and per status how many there are.
export const emailSendsKeys = {
  all: ['email-sends'] as const,
  event: (eventId: string) => [...emailSendsKeys.all, eventId] as const,
  list: (eventId: string, filters: DeliveryFilters) =>
    [...emailSendsKeys.event(eventId), 'list', filters] as const,
  count: (eventId: string, kind: TemplateKind, status: SendStatus) =>
    [...emailSendsKeys.event(eventId), 'count', { kind, status }] as const,
}
