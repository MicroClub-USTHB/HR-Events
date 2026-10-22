# HR Event Platform: read before coding

This repo has strict rules. They live in `guides/` (index: `guides/README.md`) and are enforced by hooks, checkers, git hooks and CI.

- Scope: the approved spec is `docs/Event Platform Specification v2.pdf` (read-only). Phase 1 only (F1-F12, F18). Phase 2/3, anything with no spec ID and the spec's open decisions: stop and ask.
- Architecture: backend = repository pattern, ack-style folders; frontend = feature-based, thin routes. Create code with the generators (`pnpm --filter @hr-event/web new:feature`, `pnpm --filter @hr-event/api new:module`), never by hand.
- Stack is fixed. Nothing new in a package.json without asking.
- Read the guide for the layer you touch before editing; the hooks tell you which. Load the shipped TanStack skills (`pnpm exec intent list` from the repo root) before TanStack code.
- UI: mcoli-ui components (`npx mcoli-ui@latest add <name>`) and token classes only.
- Never disable a rule or check to get green; never edit generated or protected files.
- Before finishing: `pnpm check`. Report failures honestly.
- Commits: no Co-Authored-By or AI attribution; never commit or push unless asked.
