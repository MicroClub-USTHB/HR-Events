# [FEATURE] Email templates (backend)

## 1. Context
Emails to accepted, waitlisted and rejected people need wording HR controls. There is a shared default for each kind (and optionally per person type) that HR and executives edit, and any event can override it with its
own text. Text uses a fixed list of variables only; there is no scripting.

This issue covers the API, rules and data. The screens are in the [frontend counterpart](../frontend/15-email-templates.md).

## 2. User Story
As an HR member or executive,
I want to edit the default emails and override them for one event,
So that every message sounds right without a developer.

## 3. Functional Requirements
- [ ] The API must let HR and executives create and edit the shared default template for each kind (accepted, waitlisted, rejected), optionally per person type.
- [ ] The API must let HR create an override for one event (and optionally one type) and remove it to fall back to the default.
- [ ] The system must resolve the template to use in this order: event and type, event, default and type, default.
- [ ] A template has a subject and a body using only the allowed variables: name, eventName, eventDate, eventLocation, personType, teamName, and for accepted also the QR code.
- [ ] The system must reject unknown variables and show which ones are allowed, and must escape all inserted values.
- [ ] The API must let HR preview a template rendered for a sample event person before saving.
- [ ] The seed provides a sensible default for each kind so sending works out of the box.

## 4. User Flow
1. HR opens Settings, then Email templates (or an event's Emails tab).
2. HR picks a kind and a scope (default or this event) and edits the subject and body.
3. HR clicks Preview, reads the rendered result, then saves.
4. The backend validates the variables and stores the template.
5. Later sends (issue 16) use the resolved template.

## 5. Frontend Requirements
Not part of this issue. Screens, forms and states are specified in the [frontend counterpart](../frontend/15-email-templates.md).

## 6. Backend Requirements
- Module `email` (skeleton generated: replace its placeholder table and routes): table `email_templates` (event_id nullable, person_type_id nullable, kind, subject, body, updated_by; unique event + type + kind).
- Domain: `resolve(eventId, personTypeId, kind)`, `render(template, variables)` with allow-listed variables and HTML escaping, validation of unknown variables.
- Seed: default templates per kind (idempotent script).
- Endpoints: `email-template/list`, `get/:id`, `create`, `PUT update/:id`, `DELETE delete/:id`, `POST preview`.
- Typed exceptions: template not found, unknown variable, duplicate scope.
- Domain specs for resolution order and escaping.

## 7. API Contract
Implemented by this issue.

**Endpoint:** `POST /v1/staff/email-template/create`

**Request:**
```json
{ "eventId": "c0d7…", "personTypeId": null, "kind": "accepted",
  "subject": "You are in: {{eventName}}", "body": "Hi {{name}},\n\nYou are accepted to {{eventName}} on {{eventDate}} at {{eventLocation}}.\nShow this QR code at the entrance:\n{{qrCode}}" }
```

**Success response:** `201 Created`
```json
{ "data": { "id": "8b30…", "eventId": "c0d7…", "personTypeId": null, "kind": "accepted", "subject": "You are in: {{eventName}}", "updatedBy": "123456789012345678" } }
```

**Other endpoints:** `GET list?eventId=`, `GET get/:id`, `PUT update/:id`, `DELETE delete/:id`, `POST preview`.

**Expected errors:**
- `400` — unknown variable or invalid input.
- `401` — not authenticated.
- `403` — lacks `events.create`.
- `404` — template, event or person type not found.
- `409` — a template for that scope and kind already exists.

## 8. Acceptance Criteria
- [ ] Given a default and an event override for the same kind, then the event override is used for that event and the default for others.
- [ ] Given an override is deleted, then the default applies again.
- [ ] Given a body with an unknown variable, then the API answers 400 and names it.
- [ ] Given a name containing HTML, when the preview renders, then it is escaped.
- [ ] Given a fresh database, then a default exists for accepted, waitlisted and rejected.
- [ ] Unauthorized users cannot edit templates (403).
- [ ] Invalid input is rejected with a useful error, and every protected endpoint refuses callers without the permission.

## 9. Out of Scope
Sending (issue 16), HTML or rich-text editing, attachments other than the QR, multiple languages, automatic emails.
The screens and client code (frontend counterpart).

## 10. Dependencies and References
- Related issues: 06; used by 16.
- References: scope S14, [data-model](../../guides/backend/data-model.md).
- Frontend counterpart: [frontend](../frontend/15-email-templates.md).

## 11. Definition of Done
- [ ] Backend implemented and tested.
- [ ] Shared types in `packages/contracts` match the API and the parity spec passes.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated where necessary.
