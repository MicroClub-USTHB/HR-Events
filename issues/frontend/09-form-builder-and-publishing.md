# [FEATURE] Form builder and publishing (frontend)

## 1. Context
Forms collect what an event needs from people: a registration form for participants, an application form for staff, or any other purpose such as feedback. A form targets
one workflow (required for registration) and is mirrored as an MCID inbound webhook, one per form. HR builds the fields, then opens and closes the form. Participants
reach it by a unique public link (the public page is issue 10).

This issue covers the screens and client code. The API is in the [backend counterpart](../backend/09-form-builder-and-publishing.md).

## 2. User Story
As an HR member,
I want to build a form for an event and open it when I am ready,
So that people can register, apply or give feedback.

## 3. Functional Requirements
- [ ] The UI must let HR create a form for an event with a purpose (`registration` or `other`), a name, a description, a unique slug, and a workflow (required for registration).
- [ ] The UI must let HR add, edit, reorder and delete fields: short text, long text, single choice, multiple choice, dropdown, email, phone; a required toggle; options for choice types.
- [ ] The file upload field exists in the list but is disabled until MCID can receive files.
- [ ] The UI must let HR open and close a form; opening validates the fields, the workflow and the webhook link.
- [ ] Until MCID lets a project create webhooks, HR can link a webhook an admin created by pasting its id and secret; the secret is never returned or logged.
- [ ] The UI must warn once registration is open when fields change, and refuse changes that would break the webhook schema.

## 4. User Flow
1. HR opens an event and selects Forms, then "New form".
2. HR picks the purpose and the workflow, names the form and adds fields.
3. HR links or syncs the webhook, previews the public page and clicks "Open".
4. The backend validates and sets the status to open; the public link works (issue 10).
5. HR closes the form when registration ends.

## 5. Frontend Requirements
- Feature `forms`: list per event, builder with a sortable field list and a field editor panel, live preview of the public form, status badge, open and close actions with confirmation, webhook link dialog (id and secret fields, secret masked and write-only).
- Validation: slug lowercase letters, digits and dashes; labels required; choice fields need at least two options.
- States: loading, empty ("No forms yet"), error with retry, success toast, a warning banner when editing an open form.
- Permissions: all write controls with `events.create`.

## 6. Backend Requirements
Not part of this issue. The API, rules and database changes are specified in the [backend counterpart](../backend/09-form-builder-and-publishing.md). Until it is merged, develop against MSW handlers typed with the contract in section 7.

## 7. API Contract
Consumed by this issue and implemented by the [backend counterpart](../backend/09-form-builder-and-publishing.md); the types come from `packages/contracts`.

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
- [ ] The preview matches what the public page renders, and unauthorized users see forms read-only.
- [ ] Loading, empty and error states are shown, and the screens work with the keyboard and in light and dark themes.

## 9. Out of Scope
The public page and submission (issue 10), pulling submissions (issue 11), conditional fields, multi-step forms, file upload, adopting `@mcid/form-schema`.
The API, business rules and database changes (backend counterpart).

## 10. Dependencies and References
- Related issues: 08; MCID change M2 (interim bridge: manual webhook link); consumed by 10, 11, 12.
- References: [api-endpoints](../../guides/backend/api-endpoints.md) section 3 (field mapping), scope S7.
- Needs the [backend counterpart](../backend/09-form-builder-and-publishing.md) (or mocks typed with the contract) and the frontend issues this feature builds on.

## 11. Definition of Done
- [ ] Frontend implemented and tested.
- [ ] The client matches `packages/contracts` and works against the real API once the backend issue is merged.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated where necessary.
