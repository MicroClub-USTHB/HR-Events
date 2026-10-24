# Backend security

The platform handles personal data of participants (non-members included) and gates staff actions.

## Non-negotiables

1. **Default deny.** Every route needs a session unless `@AppPublic()`. Never add `@AppPublic()` to staff routes.
2. **Authorise on the server, per action.** The UI hiding a button is not security. Permissions come from MCID
   (`events.create`, `events.responses.read`, `events.email.send`, `events.review`, `events.checkin`,
   `events.templates.manage`) and fail closed when MCID is unreachable for review decisions and template edits.
   Check-in validates the QR token against **our** database so it keeps working when MCID is down.
3. **Form answers need `events.responses.read`.** Check-in staff must never receive answers.
4. **Validate everything at the boundary** (zod), bound lengths, never trust ids or query strings.
5. **No secrets in code, logs, responses or the web bundle.** Two credentials exist: the project API key (to MCID,
   stored hashed there) and the inbound-webhook signing secret. Separate values per environment; support rotation.
6. **A typed Discord ID from a participant is a claim**, not a link, until a reviewer confirms it (spec F12).
   Membership is read live from MCID, never stored.
7. **QR tokens are opaque, random (`node:crypto`), unguessable, bound to one event, validated server-side, and
   contain no participant data.** A repeat scan is flagged; a wrong-event or invalid token is rejected.
8. **Review needs a recorded human decision** (who, when, outcome, note). Automation can never accept or reject.
9. **Idempotency keys** on ledger writes, Discord actions, email sends and submission pulls, backed by unique indexes.
10. **Audit**: the platform logs decisions, stage changes, rule runs and email sends with who and when.

## Implementation rules

- SQL only through Drizzle's builder with bound parameters; never string-built SQL from input.
- Never send `rawError`, stack traces or SQL errors to clients; the filters enforce the envelope.
- Do not log request bodies or personal data. Log ids and outcomes.
- Randomness: `node:crypto` (`randomBytes`, `randomInt`, `randomUUID`). Never `Math.random`.
- Compare secrets with `timingSafeEqual`. Hash with a vetted algorithm; do not invent crypto.
- CORS is an allow-list (`WEB_ORIGIN`). Cookies for sessions are `HttpOnly`, `Secure`, `SameSite` set; state-changing
  routes need CSRF protection once cookie sessions exist (document the chosen mechanism in the F11 change).
- Rate-limit public endpoints (participant form, QR scan) when they are built; add the mechanism with the feature.
- Dependencies: no abandoned or unvetted packages; `pnpm audit` before release.

Report a suspected vulnerability to the owner, do not describe an exploit in commits or PRs.
