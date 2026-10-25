# AI environment: how it works and how to change it

The repo is set up so **anyone's AI assistant** (Claude Code, OpenCode, Copilot, Cursor) is steered, and checked, by the
same rules **without the developer doing anything**. Humans follow the same guides; the checkers and CI do not care who typed.

## One source of truth, thin pointers

```
guides/**            <- the ONLY place rules are written (architecture, naming, style, testing, security, scope...)
   ^  linked by
AGENTS.md (root, apps/web, apps/api)   short entry points: non-negotiables + "which guide for which task" (no duplicated rules)
CLAUDE.md files                         import the AGENTS.md next to them (@AGENTS.md)
.github/copilot-instructions.md         points Copilot at AGENTS.md and guides
.claude/ and .opencode/                 agents, commands, skills (mirrored; reference guides, never restate rules)
checkers (apps/*/scripts, scripts/)     encode the mechanical rules; their error messages cite the guide
```

If a rule needs to change, it changes **in the guide first**, then in the checker that encodes it. Pointers never carry their own copy.

## Precedence when sources disagree

1. Safety, correctness, security, privacy rules in the spec.
2. The owner's explicit instruction in the conversation.
3. `guides/general/scope-and-spec.md` (owner-approved scope), then `docs/Event Platform Specification v2.pdf` for whatever it does not change.
4. The stack-specific guide (`guides/backend`, `guides/frontend`), then `guides/general`.
5. `AGENTS.md` summaries (they must agree with the guides; a disagreement is a bug: report it).
6. Existing code (a pattern is evidence of intent, not an authority over the guides).

A genuine contradiction between two documents is never resolved silently: stop, tell the owner, fix the doc.

## What runs automatically

| Mechanism | When | Effect |
| --- | --- | --- |
| `AGENTS.md` / `CLAUDE.md` | every session (all assistants) | non-negotiables and the guide map are in context |
| Claude Code `SessionStart` hooks | session start/resume/clear | print `.claude/context.md` (scope, stack, workflow) and Intent's skill catalog |
| Claude Code `PreToolUse` (Edit/Write) | before every edit | `guard.mjs` blocks generated/protected files (`routeTree.gen.ts`, lockfile, `docs/`, guardrails); `guide-context.mjs` injects the guides that apply to the file being edited |
| Claude Code `PostToolUse` (Edit/Write) | after every edit | runs the web and api architecture checkers and feeds violations back to the model |
| Intent hooks | before edits | nudge to load TanStack skills |
| OpenCode | session | reads `AGENTS.md` and `.opencode/` agents/commands/skills (no hooks: checkers and CI backstop) |
| Git `pre-commit` / `commit-msg` | every commit (human or AI) | `check:ai` + architecture checks; commit format, no attribution trailers |
| CI | every push/PR | `check:ai`, `format:check`, `lint typecheck test build`, then `test:int` (PostgreSQL service) |

## Agents, commands, skills

| Kind | Name | Purpose |
| --- | --- | --- |
| Agent (read-only reviewer) | `architecture-guardian` | review a diff against both architectures and the stack |
| | `spec-guardian` | map a task/diff to scope IDs and phase; flag out-of-scope work |
| | `state-architect` | where state/data fetching belongs (web) |
| | `ui-guardian` | mcoli-ui, tokens, light/dark, accessibility |
| | `backend-guardian` | layers, repository pattern, exceptions, DTOs, security on the API |
| Command | `/new-feature <name>` | scaffold + build a web feature the only allowed way |
| | `/new-module <name>` | scaffold + build an API module the only allowed way |
| | `/add-ui <name>` | add an mcoli-ui component with the CLI |
| | `/check` | full quality gate + guardian reviews |
| Skill | `tanstack-intent` | load shipped TanStack skills before TanStack code |
| | `mcoli-ui` | how to use the design system |
| | `engineering-guides` | which guide to read for which task (the index) |

Agents and commands cite guides by path; they never restate rules.

## Changing the AI environment without contradictions

1. Edit the **guide** (the rule's single home). If it is mechanical, update the **checker** too.
2. Add a **negative probe** (a throwaway file that must fail the checker) before trusting a new check; remove it after.
3. Update pointers only if the guide map changed (`AGENTS.md`, `engineering-guides` skill, README index).
4. Mirror `.claude/` -> `.opencode/` (agents, commands, skills must be identical in content); `pnpm check:ai` fails otherwise.
5. Run `pnpm check:ai` and the full gate. Never edit `.claude/hooks`, `.claude/settings.json`, `.intent/` or the checker
   scripts from an AI session: they are protected; the owner changes them.

## What `pnpm check:ai` verifies

- every relative link and every backticked repo path in `guides/**`, `AGENTS.md` files, agents, commands, skills exists;
- every `pnpm ...` / `pnpm --filter ... <script>` mentioned exists as a script;
- `.claude` and `.opencode` agents/commands/skills are content-identical;
- every hook command in `.claude/settings.json` points at an existing file;
- front matter of agents/commands/skills is valid;
- each `CLAUDE.md` imports its `AGENTS.md`;
- the forbidden-stack lists in the checkers equal the ones documented, and the alias list in the backend guide equals `tsconfig.json`;
- every `.env.example` variable appears in the `AGENTS.md` environment table and the other way round;
- every guide is linked from `guides/README.md`.

## For people not using an AI

Read `guides/README.md`, use the generators (`new:feature`, `new:module`), run `pnpm check:ai` and the gate, and let the git
hooks and CI catch the rest. The ecosystem works the same for you.
