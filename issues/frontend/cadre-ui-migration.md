# [DESIGN] Cadre: move the web UI to the cadre brand (frontend)

## 1. Context
The owner chose **cadre** as the platform's brand (Nov 2026). Cadre is the place where Micro Club's HR leadership manages the people ("effectif") of every
event: who takes part, as which person type, in which team or department, at which stage. In English a cadre is the core group an organisation relies on.
In French a cadre is a frame, and also a manager.

- **Mark:** four frame corners around three dots (a team). The top dot, in coral, is the lead.
- **Palette:** deep teal primary `#0F5160` (dark mode `#5CC3C9`), coral highlight `#EF7A5C`, frost and ink neutrals.
- **Type:** mcoli's two families, unchanged (Plus Jakarta Sans for titles and counts, DM Sans for text).
- **UI style, "quiet register":**
  - Light first, with a designed dark mode.
  - At most one primary action per screen.
  - People-first rows.
  - State as pills with a dot and a word; types and teams as square tags.
  - Softer corners; bordered cards without shadows.
  - Coral only for the person or team in focus.

The brand board lives outside the repository (artifact "MC HR Brand Directions", direction C). This issue is the UI side. No API change is required except the
optional headcount endpoint in step 5, which needs an owner decision first.

## 2. User Story
As an HR lead,
I want the platform to look and read like one calm tool built around people,
So that I can see the effectif of an event at a glance and trust what I am looking at.

## 3. Already done on branch `feat/cadre-theme`
- [x] `globals.css`: light `:root` and dark `:root.dark` semantic tokens replaced by the cadre values (mcoli token names unchanged, so every `Mc*` component
  picks them up). Text pairs meet WCAG AA in both modes (body 16:1, muted text 5.4:1 or better, state colours 4.7:1 or better, focus ring 3.8:1).
- [x] Radius tokens softened: `sm` 6px, `md` 8px, `lg` 10px, `xl` 14px, `2xl` 16px.
- [x] New tokens `highlight` / `highlight-foreground` (coral), mapped as `--color-highlight*`. They are not used yet; step 4 introduces the only use.
- [x] `mc-button.tsx`: the primary hover used `secondary-foreground`, which is now the same teal as `primary` (no visible hover). Hover and active now darken
  the primary itself.
- [x] `guides/frontend/ui-mcoli.md` states the cadre theme and links this plan.

## 4. Audit (web app on `origin/dev` at 70cd7c1: 150 `.tsx` files, about 24.7k lines)

**Token discipline is good.** There are no hex or `bg-[#...]` literals and no `dark:` colour overrides. The cadre switch is mostly a token swap. What remains is
identity, component shape and a few screens.

| # | Finding | Where | Effect under cadre |
| --- | --- | --- | --- |
| A1 | One raw Tailwind colour | `shared/components/ui/mc-select.tsx` (`bg-green-500`) | Ignores the theme; should be `bg-success` |
| A2 | About 150 unused mcoli palette variables (`baby-blue-*`, `purple-secondary-*`, `pink-*`, `flashy-green-*`, `orange-*`, `--it-gradient`, `bg-it-gradient`) plus their `@theme` mappings | `globals.css` | Dead weight, and an open door to reintroducing old purple, pink and orange classes |
| A3 | No brand identity: a `CalendarCheck` icon tile, "HR Event", "Micro Club staff" | `shared/components/common/AppSidebar.tsx` | The platform has no name or mark in the UI |
| A4 | Document title "HR Event Platform", no favicon (`apps/web/public/` does not exist) | `routes/__root.tsx:32` | Browser tab shows the old name |
| A5 | CRT and terminal visual language (dot-light window chrome, `>` prompts, blinking cursor, scanlines, radial glows, magnetic-filings canvas) | `TerminalPanel` (LoginPage, NoAccessPage, DashboardError), `ScanlineBackdrop` (`_auth/route.tsx`, DashboardError), `MagneticFilings` and the glow in `LandingHero` | Reads as a developer tool; contradicts the calm, executive cadre tone |
| A6 | Every badge is uppercase, tracked, semibold and square-cornered (`rounded-sm`), whatever it means | `ui/mc-badge.tsx`; used as secondary 10×, destructive 6×, primary 4×, outline 4× | State and category look the same; uppercase is noisy in dense tables |
| A7 | Person type, team and stage are plain text columns; no avatar in any row (`McAvatar` is only used in `UserMenu`) | `PeopleTable`, `ResponsesTable` (stage, team), `AttendanceTable`, `ReviewQueueTable` | Rows read as records, not people |
| A8 | Cards carry `shadow-xs` "because light cards share the page's white" | `ui/mc-card.tsx:13` | No longer true: cards are white on a frost background. Cadre cards are bordered, without shadows |
| A9 | The event Overview tab shows dates, location, phase, the description and the teams summary, but no headcount | `EventOverview` in `features/events/components/EventDetailPage.tsx` | The core of the platform (the effectif) is not visible at a glance |
| A10 | More than one primary (default-variant) button in one component: `EventPhasesSettings` (2), `TeamsPanel` (2), `ReviewBulkDecisionDialog` (2); `PersonTypeRow` renders a primary button inside every row | see paths | Breaks "one primary action per screen" |
| A11 | Only one `tabular-nums` in the app | counts, dates and times in tables | Numbers jitter between rows |
| A12 | Uppercase tracked micro-labels in `PageHeader` eyebrows, overview `dt` terms and sidebar group labels | `PageHeader.tsx`, `EventDetailPage.tsx`, `mc-sidebar.tsx` | Acceptable for eyebrows; elsewhere sentence case reads calmer |
| A13 | Public registration form uses the staff theme as is | `features/public-form/*`, route `f.$slug` | Participants never see the HR tool: needs a branding decision (section 9) |

## 5. Plan
Each step is one PR into `dev`, in order. Every step keeps `pnpm check` green, works in light and dark, and is reviewed by the `ui-guardian` agent.
Steps 1 to 4 need no API change.

### Step 1: foundations and identity (small)
- [x] A13 (default applied): the public form shows "Micro Club" only, no cadre name.
- [x] A1: `mc-select.tsx` `bg-green-500` → `bg-success`.
- [x] A2: delete the unused palette variables, their `@theme` mappings, `--it-gradient` and `bg-it-gradient`. First confirm with a grep that nothing references
  them. Keep the dark-token test green.
- [x] A3: add `shared/components/common/CadreMark.tsx`: inline SVG on a 48-unit grid with four corners, stroke 4.5 and round joins, and three dots of r5.
  Corners and two dots use `currentColor`; the lead dot uses `fill-highlight`. It takes `size` and `aria-label`, or is `aria-hidden` when decorative. Use it in
  `AppSidebar`: the mark replaces the icon tile, with the wordmark "cadre" (Plus Jakarta 800, tight tracking) and the subline "Micro Club · HR". When the sidebar
  is collapsed, show the mark alone.
- [x] A4: title "cadre · Micro Club" in `__root.tsx`. Add `apps/web/public/favicon.svg` (the mark, teal corners and coral lead) and link it.
- [x] Update `Header.tsx` and `Footer.tsx` on the landing page with the same lockup.

### Step 2: component shape (owner-approved edits of mcoli copies)
- [x] A6, `mc-badge.tsx`, two shapes:
  - `state`: `rounded-full`, sentence case, `font-medium`, `McBadgeDot` first. Tones are neutral, primary, success, warning, destructive and info, and the tone
    colours only the dot and a 10% tint.
  - `tag`: `rounded-sm`, `bg-primary/10 text-primary`, sentence case. It is for person types, teams and departments.
  - Keep the existing variants working until every call site has moved, then remove the unused ones.
- [x] A8, `mc-card.tsx`: `shadow-xs` → none (border only) and update the comment. Dialogs, popovers and drawers keep their shadows.
- [x] `DataTable`: rows at least 44px, header in `paragraph-xs` sentence case `text-muted-foreground`, `tabular-nums` on numeric and date columns (A11).
- [x] `PageHeader`: keep the eyebrow. A12: overview `dt` terms and sidebar group labels become sentence case `paragraph-xs font-medium`.
- [x] Update the "Dashboard restyle" paragraph of `ui-mcoli.md` to describe the cadre shapes and drop the Purple Stream wording.

### Step 3: retire the terminal look (A5)
- [x] `LoginPage`, `NoAccessPage`, `DashboardError`: replace `TerminalPanel` and `ScanlineBackdrop` with a quiet frame composition. Show a large `CadreMark`,
  the message in display type and one action, on `bg-surface`, with the corner-bracket motif drawn by the mark itself (no extra decoration).
- [x] `LandingHero`: remove `MagneticFilings` and the radial glow. New copy: "The people behind every event." plus one primary action ("Log in with Micro Club").
- [x] Delete `TerminalPanel.tsx`, `ScanlineBackdrop.tsx` and `MagneticFilings.tsx` once unused, with their tests.

### Step 4: people-first rows (A7)
- [x] One row anatomy for `PeopleTable`, `ReviewQueueTable`, `ResponsesTable` and `AttendanceTable`:
  - First cell: `McAvatar` initials (24px), then the name with the email below in muted text (this replaces the separate Email column on narrow screens).
  - Person type as a `tag`; team (participants) or department (staff, issue #51) as a `tag`.
  - Stage or decision as a `state` pill.
  - Times on the right in muted text with `tabular-nums`.
- [x] One status-to-tone map in `shared/lib/` (no colour decisions in features):

  | State | Tone |
  | --- | --- |
  | submitted | neutral |
  | accepted | success |
  | waitlisted | warning |
  | rejected | destructive |
  | attended | success |
  | repeat scan | warning |
  | invalid or wrong-event QR | destructive |
  | event active | primary |
  | event archived | neutral |
  | form open | success |
  | form closed | neutral |
  | identity mismatch | destructive |

- [x] The only use of `highlight`: the row whose drawer is open (`PersonDrawer`, `SubmissionDrawer`) gets a 3px `bg-highlight` start bar, (done for `PeopleTable` through `DataTable`'s `highlightedRowId`). A team lead
  marker is not built: teams have no lead in the data model. Nothing else uses coral.

### Step 5: effectif at a glance (A9), owner decision needed
- [ ] Overview tab opens on a headcount block: total people on the event in display type, one stacked bar by person type with a legend, then counts by stage and
  the existing `TeamsSummary`.
- [ ] Data source, to decide:
  - **(a)** client-side, from the people list's paged `total` with one small request per person type (no backend change, N requests);
  - **(b)** a new `GET /events/:id/people/summary`.

  (b) has no scope ID in `scope-and-spec.md`, so it is not built without the owner's approval. Start with (a) if approved.

### Step 6: primary-action discipline, voice and check-in polish (A10)
- [x] At most one primary button per screen. Checked on each flagged component: the second primary only shows in a state that excludes the first
  (`TeamsPanel` header button versus its empty state, `ReviewBulkDecisionDialog` Apply versus Done, `PersonTypeRow` Save only while renaming), so A10 was a
  false alarm. The one exception left: `EventPhasesSettings` shows the inline rename "Save" next to the "Add" form while a phase is renamed.
- [x] Copy pass, person first (no "successfully" or error codes found in the UI strings): "Yacine is accepted", "Send acceptance to 42 participants", "This QR belongs to another event", "Already checked in at 18:31".
  No "successfully", no error codes in messages.
- [x] `ScanResultPanel` (phone, already a tinted result band; its buttons are now 56px): full-width result band in the tone of the result (success, warning, destructive), the person's name in display type, and a
  Scan button at least 56px tall.

### Step 7 (optional): upstream the theme
- [ ] Contribute a `cadre` theme to the mcoli-ui registry (`packages/web/registry/themes/cadreTheme.ts`, plus `design-cadre.json`) so that
  `npx mcoli-ui init cadre` reproduces these tokens. Then this repository's tokens come from the registry instead of a hand edit.

## 6. Acceptance criteria
- [ ] No component uses a colour outside the theme tokens. `highlight` appears only where step 4 says.
- [ ] Every screen has at most one primary button.
- [ ] Badges are either `state` pills or `tag` chips; no uppercase badges remain.
- [ ] `TerminalPanel`, `ScanlineBackdrop` and `MagneticFilings` are gone.
- [ ] The sidebar, landing header, login page, favicon and title show the cadre mark and name.
- [ ] Light and dark screenshots of login, events list, event overview, people, review and check-in (phone) are attached to each PR.
- [ ] Contrast: text pairs at least 4.5:1, focus ring at least 3:1, in both modes.
- [ ] `pnpm check` is green.

## 7. Out of scope
- Any new backend endpoint without owner approval (step 5 option b).
- Email template styling (backend, issue 15). A matching cadre header can follow later.
- Renaming the repository, packages or domains. `hr-event` stays the technical name.

## 8. Dependencies and risks
- The step 1 and step 3 files (`AppSidebar`, `Header`, `LandingHero`, `mc-button`, `mc-sidebar`) are also touched by work in progress on other branches
  (`fix/ui-consistency` and local changes on `feat/6-events-phases-backend`). Merge those first, or rebase this work after them.
- Badge call sites span most features. Do step 2 before step 4 so that each feature changes once.

## 9. Decisions for the owner
1. Step 5 data source: (a) client-side totals or (b) a summary endpoint (needs a scope entry).
2. The public registration form (A13): show the event and Micro Club only (recommended, since participants don't need to know the HR tool's name), or a small
   "cadre" credit.
3. Whether to upstream the theme to mcoli-ui (step 7).

## 10. Definition of Done
- [ ] Steps 1 to 4 and 6 merged; step 5 merged or explicitly deferred.
- [ ] `guides/frontend/ui-mcoli.md` describes the final cadre components.
- [ ] `pnpm check` green on `dev`.
