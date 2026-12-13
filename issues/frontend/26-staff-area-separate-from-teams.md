# [FEATURE] Staff area, separate from participant teams (frontend)

> **Labels:** `frontend`, `enhancement`, `hr-feedback` · **Scope:** S6 (pending #20) · **Blocked by:** 20; event roles column needs backend 21 · **Blocks:** frontend 23 (Staff export)

## 1. Context
HR asked to separate departments (staff) from participant teams entirely in the UI. Today the event page has a **Teams** tab for participant teams and **no screen at all**
for staff records, although the API exists (issue 51: `GET/POST/PUT /v1/staff/staff/...`). MVP decision: separate them **visually** now; departments become real data later.
No backend change is needed beyond issue 21's role column.

## 2. User Story
As an HR member,
I want a Staff area grouped by department, apart from participant teams,
So that I never confuse the club's crew with competition teams.

## 3. Functional Requirements
- [ ] New event tab **Staff**: staff records grouped by department (free-text label), each showing the member's display name, Discord ID and event role (once issue 21 lands).
- [ ] Add a member (Discord ID + department), edit the department, archive; errors 422 (not a club member), 409 (already on staff or archived), 503 (MCID down) explained.
- [ ] Department suggestions from the labels already used on the event, to avoid "Logistics" vs "logistique".
- [ ] **Teams** tab shows participant teams only and is renamed "Participant teams"; nothing on either screen mixes the two.
- [ ] Event overview shows two separate counts: staff by department, participants by team.
- [ ] Editing hidden for members without `people: write`.

## 4. User Flow
1. HR opens the hackathon → **Staff**, clicks **Add member**, enters a Discord ID and "Logistics".
2. The member appears under Logistics.
3. HR opens **Participant teams** and sees only competition teams.

## 5. Frontend Requirements
- New feature `staff` (generator): `StaffPanel`, `DepartmentGroup`, `StaffMemberRow`, `AddStaffDialog`, `EditDepartmentDialog`; `EVENT_TABS` gains `staff`.
- Uses the existing staff endpoints; display names read through the API.
- Journey and visuals are designed with mockups first (decision record section 6, item 10).
- States: loading, empty ("No staff on this event yet"), errors; mcoli-ui only, light and dark, keyboard.

## 6. Backend Requirements
None (existing staff endpoints, issue 51). The event role column comes from backend 21.

## 7. API Contract
Consumed: `GET /v1/staff/staff/list`, `POST /v1/staff/staff/create`, `PUT /v1/staff/staff/update/:id`, `POST /v1/staff/staff/archive/:id`
([api-endpoints](../../guides/backend/api-endpoints.md) section staff).

## 8. Acceptance Criteria
- [ ] Given staff records, then the Staff tab groups them by department.
- [ ] Given a non-member Discord ID, then the dialog explains the 422 and nothing is added.
- [ ] Given the Participant teams tab, then no staff record appears there.
- [ ] Loading, empty and error states; keyboard; light and dark.

## 9. Out of Scope
Departments as data (later); linking staff records to staff event persons; invitations UI (frontend 21).

## 10. Dependencies and References
- Blocked by 20. Role column after backend 21. Blocks the Staff export of frontend 23.
- References: decision record section 6 (item 10), issue 51.

## 11. Definition of Done
- [ ] Frontend implemented and tested.
- [ ] `pnpm check` is green.
