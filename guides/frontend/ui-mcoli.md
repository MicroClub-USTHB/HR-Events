# UI: mcoli-ui, tokens, theme, accessibility

[mcoli-ui](https://mcoli-ui.microclub.info/) is the Micro Club design system (shadcn registry on Base UI).
Theme `primary` is installed (blue-led, purple accents); the palette is the theme's tokens, never invented colours.

## Rules

1. **Build from `Mc*` components** in `src/shared/components/ui/mc-*.tsx` (e.g. `McButton`, `McCard`, `McInput`).
   Need another: `cd apps/web && npx mcoli-ui@latest list` then `npx mcoli-ui@latest add <name>` (the `/add-ui`
   command does this). **Never hand-write an `mc-*` component and never add another UI kit.**
   A component added from mcoli may be **customised by editing its copied source** (variants, spacing, token classes) when
   the design needs it (owner decision, 24 Oct 2026): keep its props and API, use token classes only, and keep it the
   mcoli component (do not swap its Base UI primitive or rebuild it). Pages and layouts are composed from `Mc*` components.
   `components.json` is configured for Vite (`rsc: false`); do not re-run `shadcn init`.
2. **Token classes only**: `bg-background text-foreground`, `bg-card`, `text-muted-foreground`, `border-border`,
   `bg-primary text-primary-foreground`, `bg-destructive`, state tokens `success/warning/error/info`,
   `sidebar-*`, `chart-1..5`. **No hex/rgb/hsl/oklch literals, no arbitrary colours (`bg-[#...]`).** Checked.
3. **Type scale**: `header-xl..xs` for headings, `paragraph-xl..xs` for text, `font-mono` for code.
4. **Light and dark** come from tokens switching on the `.dark` class (set by `shared/lib/theme.ts`; an inline
   script in `__root.tsx` applies it before paint). **No `dark:` colour overrides.** (Checked.)
5. Icons: `lucide-react` only. Conditional classes: `cn()` from `@/shared/lib/utils`.
6. Tailwind v4: tokens in CSS (`@theme` in `shared/styles/globals.css`); **no `tailwind.config.*`**.
7. Variants are props (`variant`, `size`) of the `Mc*` component, not ad-hoc class piles.

## Layout and responsiveness

- Mobile first. Check-in (spec F10) runs on a **phone browser**: large touch targets (>= 44px), no hover-only
  affordances, works on poor connectivity (no blocking on non-essential requests).
- Use Tailwind breakpoints (`sm md lg`) additively. Content max width via `max-w-6xl mx-auto px-4`.
- Tables: `DataTable` inside an overflow container; on small screens prefer a card list for dense rows.

## Component rules

- Small and typed: props interface, named export, one component per file (PascalCase file).
- Every async view has **loading** (skeleton), **empty** (`EmptyState`), and **error** states.
- Destructive actions use a confirmation (`ConfirmDialog`) and name what will be lost.
- Success feedback is a toast: `toast.success(...)` from `shared/components/ui/mc-sonner` (sonner). The toaster is mounted once in
  `__root.tsx`; failures stay inline, next to what failed. When the action removes the control that had focus (archive, delete),
  move focus somewhere meaningful (`ConfirmDialog`'s `finalFocus`), since a toast never takes focus.
- Forms: native `<form>` + controlled inputs (`McInput` with `label`, `description`, `error` props), zod
  validation on submit, field errors from a 422 `errors[]`. No form library is in the stack; if complexity demands
  one (form builder, F3) **ask** (TanStack Form is the natural fit) before adding.
- Do not use `dangerouslySetInnerHTML` (sole exception: the theme init script in `__root.tsx`).

## Accessibility (non-negotiable)

Semantic elements first (`button`, `a`, `nav`, `main`, `table`); every input has a label; icons-only buttons have
`aria-label`; visible focus; keyboard reachable and operable; colour is never the only signal; images have `alt`;
dialogs trap focus and restore it (Base UI handles this: use the primitives). `jsx-a11y` rules run in oxlint.

## Theme

`shared/lib/theme.ts` (`THEME_INIT_SCRIPT`, `setThemeMode`, `applyThemeMode`, `subscribeToThemeMode`) is the only
place that touches `document.documentElement` theme and the stored choice. `ThemeToggle` uses
`useSyncExternalStore`. Modes: light, dark, auto (system).

**After `npx mcoli-ui init <theme>`** re-check `shared/styles/globals.css`: the dark tokens must be declared as `:root.dark { ... }`.
mcoli emits `.dark` before the light `:root` block, so with equal specificity the light tokens win and dark mode silently never applies
(`tests/shared/styles/dark-tokens.test.ts` fails when that happens). Also keep the `--animate-rise` block at the end of the file.
`ThemeToggle` is one icon button that cycles Light → Dark → System; its icon shows the current mode and its accessible name states
the current and the next one (replaces the three-item menu; proposed with issue #5, pending owner approval). The sidebar is docked and
full height (an owner-approved edit of `mc-sidebar.tsx`). `mc-button.tsx` adds a `focus-visible` ring to `buttonVariants`, which
shipped with `outline-none` and no keyboard focus style (issue #5). Two owner-approved token edits in `globals.css` (issue #7):
the light `--muted-foreground` is `var(--gray-blue-100)` (the theme's `#c4b5fd` is 1.8:1 on white; never reuse `--primary` for
muted text), and the `header-*` utilities set `font-weight: 700` (the theme sets none, so headings rendered at 400).
Dashboard restyle (owner-approved, Purple Stream-inspired, tokens only): `mc-sidebar.tsx` marks the active item with a
`sidebar-primary` left bar and a `sidebar-primary/15` tint (hover `/10`) instead of the orange `sidebar-accent`, and group labels are
uppercase; `mc-card.tsx` adds an `interactive` variant (primary ring on hover and on a focused link inside); `mc-tabs.tsx` adds a `line`
variant to `McTabsList` (primary underline on the active tab) and an `outline-primary` focus outline on every trigger (a ring would be
hidden by the active tab's ring); `mc-badge.tsx` badges are 4px-radius uppercase semibold chips. Every page heading is `PageHeader`
(`shared/components/common`): an uppercase area label, the `h1`, description and actions.
