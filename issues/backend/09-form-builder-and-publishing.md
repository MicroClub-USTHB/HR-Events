# [FEATURE] Form builder and publishing (backend)

## 1. Context
Forms collect what an event needs from people: a registration form for participants, an application form for staff, or any other purpose such as feedback. A form targets
one workflow (required for registration) and is mirrored as an MCID inbound webhook, one per form. HR builds the fields, then opens and closes the form. Participants
reach it by a unique public link (the public page is issue 10).

This issue covers the API, rules and data. The screens are in the [frontend counterpart](../frontend/09-form-builder-and-publishing.md).

## 2. User Story
As an HR member,
I want to build a form for an event and open it when I am ready,
So that people can register, apply or give feedback.

## 3. Functional Requirements
- [ ] The API must let HR create a form for an event with a purpose (`registration` or `other`), a name, a description, a unique slug, and a workflow (required for registration).
- [ ] The API must let HR add, edit, reorder and delete fields: short text, long text, single choice, multiple choice, dropdown, email, phone; a required toggle; options for choice types.
- [ ] The file upload field exists in the list but is disabled until MCID can receive files.
- [ ] The system must keep a reserved `discord_id` field and make it mandatory when the workflow is for `staff` or `participant`.
- [ ] The API must let HR open and close a form; opening validates the fields, the workflow and the webhook link.
- [ ] The system must mirror the form as an MCID webhook schema (flat fields plus `client_ref`) and store the webhook id and the signing secret encrypted.
- [ ] Until MCID lets a project create webhooks, HR can link a webhook an admin created by pasting its id and secret; the secret is never returned or logged.
- [ ] The system must warn once registration is open when fields change, and refuse changes that would break the webhook schema.
- [ ] Forms are archived, not deleted.

## 4. User Flow
1. HR opens an event and selects Forms, then "New form".
2. HR picks the purpose and the workflow, names the form and adds fields.
3. HR links or syncs the webhook, previews the public page and clicks "Open".
4. The backend validates and sets the status to open; the public link works (issue 10).
5. HR closes the form when registration ends.

## 5. Frontend Requirements
Not part of this issue. Screens, forms and states are specified in the [frontend counterpart](../frontend/09-form-builder-and-publishing.md).

## 6. Backend Requirements
- Module `form` (skeleton generated: replace its placeholder table and routes): tables `forms` and `form_fields`; depends on `event` and `workflow`; uses the kit secret service and `McidWebhookService`.
- Domain: field-set rules (unique keys, mandatory `discord_id` for `staff` and `participant` workflows), open validation, mapping of field types to MCID field types, status transitions.
- Endpoints: form list, get, create, update, archive; field create, update, reorder, delete; open, close, `link-webhook`, `sync-webhook` (enabled when MCID contract M2 exists).
- Never serialise `webhook_secret_enc`; responses carry only whether a webhook is linked.
- Typed exceptions: form not found, slug taken, workflow required, invalid field set, form archived, webhook not linked, field type disabled.

## 7. API Contract
Implemented by this issue.

**Endpoint:** `POST /v1/staff/form/create`

**Request:**
```json
{ "eventId": "c0d7…", "workflowId": "e4b8…", "purpose": "registration", "name": "Hackathon registration", "slug": "hackathon-2026", "description": "Register your team" }
```

**Success response:** `201 Created`
```json
{ "data": { "id": "f31c…", "slug": "hackathon-2026", "purpose": "registration", "status": "draft", "webhookLinked": false, "fields": [ { "key": "discord_id", "type": "short_text", "required": true } ] } }
```

**Other endpoints:** `GET list`, `GET get/:id`, `PUT update/:id`, `POST archive/:id`, `POST field/create`, `PUT field/update/:fieldId`, `PUT field/reorder/:formId`,
`DELETE field/delete/:fieldId`, `POST open/:id`, `POST close/:id`, `POST link-webhook/:id`, `POST sync-webhook/:id`.

**Expected errors:**
- `400` — invalid input.
- `401` — not authenticated.
- `403` — lacks `events.create`.
- `404` — form, field, event or workflow not found.
- `409` — slug taken, form archived, invalid field set, form not ready to open.
- `503` — MCID unreachable during sync.

## 8. Acceptance Criteria
- [ ] Given a registration form without a workflow, when HR creates it, then the API answers 400.
- [ ] Given a workflow whose type requires the Discord ID, when the form is created, then the `discord_id` field exists and cannot be made optional.
- [ ] Given a form without a linked webhook, when HR opens it, then the API answers 409 with the reason.
- [ ] Given the webhook secret was stored, when any form endpoint is called, then the secret never appears in a response or a log.
- [ ] Given the file upload type, when HR adds it, then it is refused as disabled.
- [ ] Given the same slug on another form, when HR saves, then the API answers 409.
- [ ] Unauthorized users cannot change forms (403).
- [ ] Invalid input is rejected with a useful error, and every protected endpoint refuses callers without the permission.

## 9. Out of Scope
The public page and submission (issue 10), pulling submissions (issue 11), conditional fields, multi-step forms, file upload, adopting `@mcid/form-schema`.
The screens and client code (frontend counterpart).

## 10. Dependencies and References
- Related issues: 08; MCID change M2 (interim bridge: manual webhook link); consumed by 10, 11, 12.
- References: [api-endpoints](../../guides/backend/api-endpoints.md) section 3 (field mapping), scope S7.
- Frontend counterpart: [frontend](../frontend/09-form-builder-and-publishing.md).

## 11. Definition of Done
- [ ] Backend implemented and tested, including secret handling.
- [ ] Shared types in `packages/contracts` match the API and the parity spec passes.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated (field mapping matches the MCID schema validator).
