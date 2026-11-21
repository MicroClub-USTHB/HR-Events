# Security and performance (frontend)

## Security

1. **No secrets in the bundle.** Only `VITE_*` (public) variables; validated in `shared/lib/env.ts`. The MCID API key,
   webhook secrets and email credentials live in the API only.
2. **Session = HttpOnly cookie** issued by the API. No tokens in `localStorage`/JS. `apiClient` sends credentials.
3. **UI permissions are cosmetic.** Hiding a button never replaces a server check. Use `useCan` to adapt;
   the API returns 401/403 and the UI must handle it.
4. **XSS**: React escapes by default. No `dangerouslySetInnerHTML` (only the theme init script). Render user-submitted
   form answers as text, never as HTML. Validate/encode URLs before using them in `href` (`https:` only).
5. External links: `target="_blank"` needs `rel="noopener noreferrer"` (lint-enforced).
6. **Personal data**: show form answers only to roles with `events.responses.read`; never log them to the console;
   never put them in URLs or query keys beyond ids.
7. **QR tokens** are opaque server values: never derive, log or store them client-side beyond the scan result. One exception
   (owner decision, 20 Nov 2026): a person's details show their active code (QR and token text, to type at the door when a
   QR will not scan) to members with `events.create` only, held in the Query cache and never persisted or logged.
8. Do not add third-party scripts, analytics or fonts from new origins without asking (privacy of non-member participants).
9. Treat all API data as untrusted: it is typed by contract but still rendered safely.

## Performance

- Route-level code splitting is automatic. Keep heavy libraries out of the landing path.
- Select narrowly from stores; keep `queryOptions` stable; set `staleTime` for rarely-changing data.
- Table `features`/`columns`/`data` are stable references (module scope/`useMemo`); never create columns inline.
- Lists over ~100 rows use paging (staff lists are server-paged) or virtualisation (ask before adding a library).
- Images: explicit width/height, lazy for below-the-fold. Avoid layout shift (skeletons match final size).
- Measure before optimising; do not add `useMemo`/`useCallback` speculatively.

## Check-in (phone, spotty network)

Check-in must tolerate poor connectivity: show clear pending/failed states, never double-submit a scan (disable
while pending), and show the server's "already checked in" flag as a distinct state. Offline queueing is an open
decision (spec #5): do not build it unasked.
