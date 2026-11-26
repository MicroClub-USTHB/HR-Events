// The table marks each person's link with `data-person-link`, so the drawer can give focus back to it on close.
export function personLinkSelector(eventPersonId: string): string {
  return `[data-person-link="${CSS.escape(eventPersonId)}"]`
}
