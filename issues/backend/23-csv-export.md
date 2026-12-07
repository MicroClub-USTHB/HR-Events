# [FEATURE] CSV export of responses, people and staff (backend)

> **Labels:** `backend`, `enhancement`, `hr-feedback` · **Scope:** S17 (pending #20) · **Blocked by:** 20, 21, 22 · **Blocks:** frontend 23

## 1. Context
HR needs to take participant lists, staff lists and form responses out of the platform (Google Sheets, Excel). There is no export today. CSV **import** is parked
(the current import only accepts MCID's admin export; the general import proposal is kept in the decision record section 5.3).

The screens are in the [frontend counterpart](../frontend/23-csv-export.md). Design: decision record section 5.2.

## 2. User Story
As an HR member,
I want to export what I see on Responses, People and Staff as a CSV,
So that I can work with it in Google Sheets or Excel.

## 3. Functional Requirements
- [ ] Export responses of one form: one row per submission, one column per field (labels as headers, in form order), plus submitted-at, person name, stage.
- [ ] Export people of one event: name, email, Discord ID, organization, type, stage, team, check-in time. **No answers.**
- [ ] Export staff of one event: Discord ID, display name (from MCID), department, event role.
- [ ] Each export takes the same filters as its list endpoint, so it exports what is on screen.
- [ ] CSV UTF-8 **with BOM**, RFC 4180 quoting; file name `<event>-<what>-<yyyy-mm-dd>.csv`.
- [ ] **CSV injection protection:** cells starting with `=`, `+`, `-`, `@`, tab or carriage return are prefixed with `'`.
- [ ] Every export writes an audit entry (`export.responses` / `export.people` / `export.staff`) with filters and row count.
- [ ] Access: responses need `answers: read`; people and staff need `people: read`.

## 4. User Flow
1. An HR member filters People to accepted participants of team 7.
2. They click **Export**; the browser downloads `hackathon-people-2026-12-07.csv`.
3. The audit log shows the export with its filters and row count.

## 5. Frontend Requirements
Not part of this issue. See the [frontend counterpart](../frontend/23-csv-export.md).

## 6. Backend Requirements
- A shared `CsvWriterUtil` in `apps/api/src/common` (BOM, quoting, injection guard), next to the existing `SubmissionCsvUtil` parser; no new library.
- Responses are **streamed** in pages from the repository so a large form never loads in memory.
- Endpoints live in their owning modules: `submission`, `person`, `staff`. Staff display names are read from MCID in batches; MCID down → 503 for staff export only.
- Specs: injection guard, BOM, quoting of commas/quotes/newlines, filters respected, no answers in the people export, audit entry written.

## 7. API Contract
Implemented by this issue. Response: `200 text/csv; charset=utf-8` with `Content-Disposition: attachment`.

| Method and path | Access | Query |
| --- | --- | --- |
| `GET /v1/staff/submission/export` | answers read | `formId` + the responses list filters |
| `GET /v1/staff/person/export` | people read | `eventId` + the people list filters (type, stage, team, search) |
| `GET /v1/staff/staff/export` | people read | `eventId`, `department`, search |

**Expected errors:** `401`, `403`, `404` unknown form/event, `503` MCID unavailable (staff export only).

## 8. Acceptance Criteria
- [ ] Given a filtered People list, then the export holds exactly the filtered rows.
- [ ] Given a cell `=HYPERLINK(...)`, then the file contains `'=HYPERLINK(...)`.
- [ ] Given accents and Arabic names, then the file opens correctly in Excel and Google Sheets.
- [ ] Given a member without `answers: read`, then the responses export answers 403.
- [ ] Given any export, then one audit entry records it with its row count.

## 9. Out of Scope
CSV import (parked); `.xlsx` output; scheduled exports.

## 10. Dependencies and References
- Blocked by 20, 21 (access), 22 (audit entry).
- References: decision record section 5, existing list endpoints of issues 07, 12 and 51.

## 11. Definition of Done
- [ ] Backend implemented and tested; `pnpm check` is green.
- [ ] `api-endpoints.md` updated.
