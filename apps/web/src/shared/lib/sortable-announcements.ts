import type { Announcements, UniqueIdentifier } from '@dnd-kit/core'

// What a screen reader hears while a sortable list is dragged: names and places, never the raw ids
// dnd-kit announces by default.
export function sortableAnnouncements(
  ids: UniqueIdentifier[],
  nameOf: (id: UniqueIdentifier) => string,
): Announcements {
  const place = (id: UniqueIdentifier) =>
    `position ${ids.indexOf(id) + 1} of ${ids.length}`
  return {
    onDragStart: ({ active }) =>
      `Picked up ${nameOf(active.id)}, ${place(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over ? `${nameOf(active.id)} is over ${place(over.id)}.` : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? `${nameOf(active.id)} dropped at ${place(over.id)}.`
        : `${nameOf(active.id)} dropped.`,
    onDragCancel: ({ active }) =>
      `Moving ${nameOf(active.id)} was cancelled. It stays at ${place(active.id)}.`,
  }
}
