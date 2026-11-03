/** A full page load: the app restarts, so the query cache and every store are emptied. */
export function hardRedirect(path: string): void {
  window.location.assign(path)
}
