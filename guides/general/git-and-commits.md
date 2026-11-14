# Git and commits

## Commit messages (enforced by `.githooks/commit-msg`)

- First line: `<type>(<scope>): <description>`: imperative mood, no trailing period, <= 100 characters.
- `type`: `build chore ci docs feat fix hotfix perf refactor revert style test`.
- `scope` (optional, recommended): the module/feature (`event`, `web`, `api`, `contracts`, `ai`).
- **No attribution trailers**: no `Co-Authored-By`, no "Generated with ..." lines, no tool/AI signatures: in commits
  **or** pull-request descriptions. The hook rejects them.
- Detail that does not fit the subject goes in the PR description.

Examples: `feat(event): add staff event list endpoint`, `fix(web): keep previous page while paging`.

## When to commit

**Never commit or push unless the owner asks in that exchange.** Finishing a task, a green gate or an earlier approval does
not grant it. Propose the message and wait. Leave the work tree dirty for the owner to review.

## Branches and PRs

- Branch from `dev`: `<type>/<short-kebab-description>`, and open the PR against `dev`. No direct pushes to `dev` or `main`.
- `main` is production: it only receives release PRs from `dev`.
- PRs use `.github/pull_request_template.md`: what and why (link the issue), how it was checked, checklist.
- One concern per PR. Keep generated files (`routeTree.gen.ts`, `drizzle/*.sql`) in the PR that changed their source.
- Never force-push shared branches; never rewrite published history; never `--no-verify` to skip the hooks.

## Never commit

`.env` files (only `.env.example`), secrets, `node_modules`, `dist`, coverage, personal data, files from `docs/` edited by an agent.

## Hooks

`.githooks/` is activated by `pnpm install` (`prepare` script sets `core.hooksPath`):

- `pre-commit`: `pnpm check:ai` and the architecture checks (fast, no network).
- `commit-msg`: format and attribution check above.

Run `pnpm turbo run lint typecheck test build` before pushing; CI runs the same.
