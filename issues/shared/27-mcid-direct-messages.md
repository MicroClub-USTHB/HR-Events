# [FEATURE] MCID: send a Discord DM to a member for a project (MCID repository)

> **Labels:** `mcid`, `enhancement`, `hr-feedback` · **Blocked by:** none · **Blocks:** Discord DM prompts in 25 (the rest of 25 ships without it); possibly the Discord role list in 21

## 1. Context
Agenda prompts (issue 25) must reach HR as a Discord DM. MCID can post into a channel (`apps/api/src/modules/channels/channels.controller.ts` `sendMessage`) but has no way for a
project to DM a member. This issue is meant to be copied into the MCID repository's tracker.

## 2. User Story
As the Event Platform backend,
I want to ask MCID to DM a club member,
So that agenda prompts reach HR on their phone even when the platform isn't open.

## 3. Functional Requirements
- [ ] A project endpoint sends a DM to one member of a server the project can access: `{ serverId, discordId, content, components? }`, with an idempotency key.
- [ ] A new project scope (e.g. `send_direct_messages`) gates it.
- [ ] Refuses members of servers the project can't access (`404`), and members with DMs closed (`409` with a clear reason, so the caller stops retrying).
- [ ] Rate limited per project; audited like other project calls.
- [ ] **Verify for issue 21:** a project endpoint listing a server's Discord roles (id, name, color, position). Add it here if missing.
- [ ] Ships with its docs page and regenerated OpenAPI reference.

## 4. User Flow
1. The Event Platform's DM worker calls the endpoint with an idempotency key.
2. MCID's bot opens a DM and sends the message.
3. MCID answers with the message id, or 409 if the member's DMs are closed.

## 5. Frontend Requirements
None.

## 6. Backend Requirements
In MCID: a project controller action using the existing Discord client (`discord.service.ts`), the scope in `PROJECT_SCOPES`, idempotency through the existing `idempotency` module.

## 7. API Contract
Proposed:

**Endpoint:** `POST /api/projects/messages/direct` (project API key, scope `send_direct_messages`, header `Idempotency-Key`)
```json
{ "serverId": "…", "discordId": "…", "content": "Dinner is planned now. Open the platform to log it or delay it: https://…" }
```
`201` `{ "data": { "messageId": "…" } }` · `404` server or member not accessible · `409` DMs closed · `429` rate limited.

## 8. Acceptance Criteria
- [ ] Given a member of an accessible server, then they receive the DM once even if the call is retried with the same key.
- [ ] Given a member with closed DMs, then the answer is 409 and nothing is retried.
- [ ] Given a project without the scope, then the answer is 403.

## 9. Out of Scope
Interactive buttons in the DM (the message links to the platform); group DMs.

## 10. Dependencies and References
- Used by issue 25 (DM job) and possibly 21 (Discord role list).
- Previous MCID tracking issue: [18](18-mcid-changes.md).

## 11. Definition of Done
- [ ] Built and merged in MCID with docs and OpenAPI.
- [ ] The Event Platform's MCID client and fake MCID updated.
