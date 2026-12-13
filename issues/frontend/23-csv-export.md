# [FEATURE] CSV export of responses, people and staff (frontend)

> **Labels:** `frontend`, `enhancement`, `hr-feedback` · **Scope:** S17 (pending #20) · **Blocked by:** backend 23, frontend 21; Staff export also needs frontend 26 · **Blocks:** none

## 1. Context
HR exports what they see on Responses, People and Staff (see the [backend counterpart](../backend/23-csv-export.md)).

## 2. User Story
As an HR member,
I want an Export button on the lists I work with,
So that I get the same rows I'm looking at in a file.

## 3. Functional Requirements
- [ ] An **Export** button on Responses (per form), People (per event) and Staff (per event, once issue 26 lands).
- [ ] It sends the list's current filters, so the file matches the screen.
- [ ] It shows progress while downloading and a clear error on failure.
- [ ] Hidden for members without the needed access (`answers: read` for responses, `people: read` otherwise).

## 4. User Flow
1. An HR member filters Responses by stage "accepted".
2. They click **Export**; a spinner shows; the file downloads.

## 5. Frontend Requirements
- In features `submissions`, `people` and the Staff area of issue 26: an `ExportButton` that downloads through the existing axios `apiClient` (`responseType: 'blob'`) and saves with
  the file name from `Content-Disposition`.
- Filters come from the same URL search params the tables use.
- States: idle, downloading, error (toast with retry).
- mcoli-ui only, light and dark, keyboard accessible.

## 6. Backend Requirements
Not part of this issue. See the [backend counterpart](../backend/23-csv-export.md).

## 7. API Contract
Consumed by this issue; identical to section 7 of the [backend counterpart](../backend/23-csv-export.md).

## 8. Acceptance Criteria
- [ ] Given filters on a list, then the downloaded file contains the same rows.
- [ ] Given a failed export, then a toast explains it and offers a retry.
- [ ] Given a member without access, then the button is not shown.

## 9. Out of Scope
Import (parked); choosing columns.

## 10. Dependencies and References
- Blocked by backend 23 and frontend 21; Staff export needs frontend 26.
- References: decision record section 5.

## 11. Definition of Done
- [ ] Frontend implemented and tested; works against the real API.
- [ ] `pnpm check` is green.
