# [FEATURE] Form builder like Google Forms, with sections (frontend)

> **Labels:** `frontend`, `enhancement`, `hr-feedback` · **Scope:** S7 / S18 (pending #20) · **Blocked by:** backend 24, frontend 21 · **Blocks:** none

## 1. Context
HR uses Google Forms and asked for the builder to work **exactly like it**, improvements later. The backend adds sections and answer-based routing
(see the [backend counterpart](../backend/24-form-sections-and-conditional-sections.md)).

## 2. User Story
As an HR member,
I want to build forms the way I do in Google Forms,
So that I don't have to learn a new tool.

## 3. Functional Requirements
- [ ] **Builder copies Google Forms:** a vertical stack of cards on a centered column; the form header card (title, description); one card per question, edited in place
  (label, type picker, options, required toggle, duplicate, delete); a floating toolbar to add a question or a section; drag to reorder.
- [ ] **Sections** appear as blocks with their own header card ("Section 2 of 4"), and an "After section 2: continue to next / go to section / submit" picker.
- [ ] **"Go to section based on answer"** on single choice and dropdown cards: a section picker next to each option.
- [ ] **Preview** walks the pages exactly as a participant would, with Back / Next.
- [ ] **Public form** is paged with Back / Next and a progress indicator, using `resolveFormPath` from contracts.
- [ ] Save-time errors from the API (invalid routing, mandatory field outside section 1, locked schema) are shown on the card concerned.
- [ ] Editing hidden for members without `forms: write`.

## 4. User Flow
1. HR opens a draft form, clicks **Add section**, names it "Team".
2. On "Do you have a team?" they turn on "Go to section based on answer": Yes → Team, No → Solo.
3. They open **Preview**, answer No, and land on Solo.
4. They open the form; the public page shows the same pages.

## 5. Frontend Requirements
- Rework of feature `forms` (`FormBuilderPage`, `FormFieldList`, `FormFieldEditor`, `FieldPalette`, `FormPreview`) and `public-form`.
- New components: `SectionCard`, `AfterSectionPicker`, `OptionRoutingPicker`, `QuestionToolbar`.
- Builder state stays in TanStack Query + local state (no new state library); optimistic reorder.
- Visual reference: Google Forms editor and respondent view, rebuilt with mcoli-ui and token classes (no Google assets or branding).
- Keyboard: reorder with keyboard, focus moves to a new card; light and dark.

## 6. Backend Requirements
Not part of this issue. See the [backend counterpart](../backend/24-form-sections-and-conditional-sections.md).

## 7. API Contract
Consumed by this issue; identical to section 7 of the [backend counterpart](../backend/24-form-sections-and-conditional-sections.md).

## 8. Acceptance Criteria
- [ ] Given a form with routing, then the preview and the public form follow the same path as the API.
- [ ] Given an invalid jump, then the card shows the API's reason and nothing is saved.
- [ ] Given an opened form, then the builder is read-only with the lock explained.
- [ ] HR can build a multi-section form without instructions (checked with one HR member).
- [ ] Loading, empty and error states; keyboard; light and dark.

## 9. Out of Scope
File upload, collect emails, limit to 1 response, quiz mode, themes, new field types.

## 10. Dependencies and References
- Blocked by backend 24 and frontend 21.
- References: decision record section 4.6, existing frontend issues 09 and 10.

## 11. Definition of Done
- [ ] Frontend implemented and tested; works against the real API.
- [ ] `pnpm check` is green.
