---
name: mcoli-ui
description: How to use the mcoli-ui design system (shadcn registry on Base UI) in this project. Use for any UI work.
---

# mcoli-ui

Rules, tokens, theming and accessibility live in `guides/frontend/ui-mcoli.md`. Short form:

- Components are added with `npx mcoli-ui@latest add <name>` (run in `apps/web`; `list` shows names), never hand-written.
- Tokens only (`bg-card`, `text-muted-foreground`, ...), dark mode through the `.dark` class set by `src/shared/lib/theme.ts`.
- Docs: https://mcoli-ui.microclub.info/docs/introduction
