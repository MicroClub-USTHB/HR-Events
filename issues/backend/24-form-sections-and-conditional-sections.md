# [FEATURE] Form sections and conditional sections (backend)

> **Labels:** `backend`, `enhancement`, `hr-feedback` · **Scope:** S7 / S18 (pending #20) · **Blocked by:** 20, 21, 22 · **Blocks:** frontend 24

## 1. Context
HR builds forms in Google Forms and wants the builder to work **exactly like it**: pages (sections) and "go to section based on answer". Today fields are one flat list and
MCID keeps a flat copy of the schema with one `required` flag per field.

The screens are in the [frontend counterpart](../frontend/24-form-sections-and-conditional-sections.md). Design: decision record section 4.

## 2. User Story
As an HR member,
I want to split a form into sections and send people to a section depending on their answer,
So that each person only sees the questions that apply to them.

## 3. Functional Requirements
- [ ] A form has ordered **sections** (title, description); every field belongs to one section.
- [ ] After a section: continue to next, go to a section, or submit.
- [ ] A single choice or dropdown field can route each option to a section or to submit. At most one routing field per section.
- [ ] **Forward only:** every target is a later section.
- [ ] Mandatory fields (Discord ID on staff/participant forms, the team field) must be in section 1.
- [ ] At submit, the path is computed from the answers; `required` is enforced only on visited sections; answers of unvisited sections are dropped.
- [ ] MCID schema: a field is `required` only if it is required **and** on every possible path; otherwise sent as optional.
- [ ] Existing forms are migrated to one section holding all their fields, with no behaviour change.
- [ ] Sections and routing lock with the schema once the form is opened (existing lock).
- [ ] Every builder change writes an audit entry.

## 4. User Flow
1. HR adds section 2 "Team" and section 3 "Solo", and sets "Do you have a team? Yes → section 2, No → section 3".
2. A participant answers "No"; the public form skips section 2.
3. The API validates only sections 1 and 3, drops any section 2 answers, and forwards the submission through the existing pipeline.

## 5. Frontend Requirements
Not part of this issue. See the [frontend counterpart](../frontend/24-form-sections-and-conditional-sections.md).

## 6. Backend Requirements
- Module `form`: new table `form_sections` (id, form_id, title, description, position unique per form, after_action `next|goto|submit`, after_goto_section_id);
  `form_fields` gains `section_id not null`; the unique index `(form_id, position)` becomes `(section_id, position)`; routing stored in `settings.routing`
  (`{ "<option>": "<sectionId>" | "submit" }`).
- Data migration: one section per existing form.
- Shared pure function `resolveFormPath(sections, fields, answers) → sectionIds` in `packages/contracts`, used by the API, the public form and the preview.
- Save-time validation with typed exceptions: target missing or not later, two routing fields in one section, mandatory field outside section 1, routing on a removed option.
- Submit path (`submission` module): compute the path, enforce required on visited sections, drop the rest.
- `form.mcid-schema.util.ts`: enumerate paths (the form is a small DAG) and send `required` only for fields on every path.
- CSV import (MCID bridge) applies the same path validation.
- Specs: path resolution table tests, validation errors, migration keeps old forms identical, MCID schema required flags.

## 7. API Contract
Implemented by this issue.

| Method and path | Access | Purpose |
| --- | --- | --- |
| `GET /v1/staff/form/get/:id` | forms read | now returns `sections[]`, each with its `fields[]` |
| `POST /v1/staff/form/section/create` | forms write | `{ formId, title, description?, position }` |
| `PUT /v1/staff/form/section/update/:id` | forms write | title, description, position, `afterAction`, `afterGotoSectionId` |
| `DELETE /v1/staff/form/section/delete/:id` | forms write | only while the form is draft; its fields move to the previous section |
| `PUT /v1/staff/form/field/update/:id` | forms write | existing route, now also takes `sectionId` and `settings.routing` |
| `GET /v1/public/form/get/:slug` | public | now returns sections and routing |

**Expected errors:** `400` invalid routing (with the reason) · `409` schema locked · `422` mandatory field outside section 1.

## 8. Acceptance Criteria
- [ ] Given "No → section 3", when a participant answers No, then section 2 is skipped and its required fields are not enforced.
- [ ] Given answers sent for a skipped section, then they are not stored.
- [ ] Given a jump to an earlier section, then saving is refused.
- [ ] Given an existing form, then after migration it behaves exactly as before.
- [ ] Given a field only on one branch, then MCID's schema marks it optional.

## 9. Out of Scope
File upload (disabled until MCID supports files); "collect emails" / "limit to 1 response" (need a Google sign-in); quiz mode; new field types (linear scale, grids, time)
unless HR asks.

## 10. Dependencies and References
- Blocked by 20, 21, 22.
- References: decision record section 4, existing issue 09 (form builder) and 10 (public form).

## 11. Definition of Done
- [ ] Backend implemented and tested; migration verified on a copy of real forms.
- [ ] Contracts updated (`resolveFormPath`); `pnpm check` is green.
- [ ] `data-model.md` and `api-endpoints.md` updated.
