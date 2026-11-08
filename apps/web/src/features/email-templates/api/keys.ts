// The template list is read whole: the shared defaults alone, or the defaults plus one event's overrides.
export const emailTemplatesKeys = {
  all: ['email-templates'] as const,
  lists: () => [...emailTemplatesKeys.all, 'list'] as const,
  /** null for the shared defaults only. */
  list: (eventId: string | null) =>
    [...emailTemplatesKeys.lists(), { eventId }] as const,
}
