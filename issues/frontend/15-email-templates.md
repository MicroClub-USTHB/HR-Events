# [FEATURE] Email templates (frontend)

## 1. Context
Emails to accepted, waitlisted and rejected people need wording HR controls. There is a shared default for each kind (and optionally per person type) that HR and executives edit, and any event can override it with its
own text. Text uses a fixed list of variables only; there is no scripting.

This issue covers the screens and client code. The API is in the [backend counterpart](../backend/15-email-templates.md).

## 2. User Story
As an HR member or executive,
I want to edit the default emails and override them for one event,
So that every message sounds right without a developer.

## 3. Functional Requirements
- [ ] The UI must let HR and executives create and edit the shared default template for each kind (accepted, waitlisted, rejected), optionally per person type.
- [ ] The UI must let HR create an override for one event (and optionally one type) and remove it to fall back to the default.
- [ ] The UI must let HR preview a template rendered for a sample event person before saving.

## 4. User Flow
1. HR opens Settings, then Email templates (or an event's Emails tab).
2. HR picks a kind and a scope (default or this event) and edits the subject and body.
3. HR clicks Preview, reads the rendered result, then saves.
4. The backend validates the variables and stores the template.
5. Later sends (issue 16) use the resolved template.

## 5. Frontend Requirements
- Feature `email`: templates page with a table of defaults and overrides, editor with subject input, body textarea and a variable picker that inserts allowed variables, live preview, "remove override" action.
- Validation messages for unknown variables; a banner showing which template currently applies to an event.
- No rich-text or HTML editor library: plain text with line breaks.
- States: loading, empty (no override yet, default shown), error with retry, success toast.
- Permissions: write controls with `events.create`; read for `events.create` or `events.email.send`.

## 6. Backend Requirements
Not part of this issue. The API, rules and database changes are specified in the [backend counterpart](../backend/15-email-templates.md). Until it is merged, develop against MSW handlers typed with the contract in section 7.

## 7. API Contract
Consumed by this issue and implemented by the [backend counterpart](../backend/15-email-templates.md); the types come from `packages/contracts`.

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
- [ ] Unauthorized users see templates read-only.
- [ ] Given the variable picker, then choosing a variable inserts it at the cursor and unknown variables are flagged before saving.
- [ ] Given Preview, then the rendered subject and body are shown for a sample person.
- [ ] Loading, empty and error states are shown, and the screens work with the keyboard and in light and dark themes.

## 9. Out of Scope
Sending (issue 16), HTML or rich-text editing, attachments other than the QR, multiple languages, automatic emails.
The API, business rules and database changes (backend counterpart).

## 10. Dependencies and References
- Related issues: 06; used by 16.
- References: scope S14, [data-model](../../guides/backend/data-model.md).
- Needs the [backend counterpart](../backend/15-email-templates.md) (or mocks typed with the contract) and the frontend issues this feature builds on.

## 11. Definition of Done
- [ ] Frontend implemented and tested.
- [ ] The client matches `packages/contracts` and works against the real API once the backend issue is merged.
- [ ] Relevant automated tests pass; `pnpm check` is green.
- [ ] Documentation updated where necessary.
