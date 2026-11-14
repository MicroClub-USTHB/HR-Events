// A public form is read whole by its slug; the definition is the only server data this feature caches.
export const publicFormKeys = {
  all: ['public-form'] as const,
  details: () => [...publicFormKeys.all, 'detail'] as const,
  detail: (slug: string) => [...publicFormKeys.details(), slug] as const,
}
