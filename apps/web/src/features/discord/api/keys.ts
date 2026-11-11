// One Discord state per event; the layout list is club-wide and read whole (the service reads every page).
export const discordKeys = {
  all: ['discord'] as const,
  details: () => [...discordKeys.all, 'detail'] as const,
  detail: (eventId: string) => [...discordKeys.details(), eventId] as const,
  layouts: () => [...discordKeys.all, 'layouts'] as const,
  layoutList: () => [...discordKeys.layouts(), 'list'] as const,
}
