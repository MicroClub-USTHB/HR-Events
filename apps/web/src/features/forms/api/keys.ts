// An event's forms are read whole (the service reads every page); one detail per form, with its fields.
export const formsKeys = {
  all: ['forms'] as const,
  lists: () => [...formsKeys.all, 'list'] as const,
  list: (eventId: string) => [...formsKeys.lists(), eventId] as const,
  details: () => [...formsKeys.all, 'detail'] as const,
  detail: (id: string) => [...formsKeys.details(), id] as const,
}
