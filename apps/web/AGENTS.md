<!-- intent-skills:start -->
## Skill Loading

Use the repository’s installed Intent. If it is unavailable, report the missing dependency instead of downloading a replacement.
Before editing files for a substantial task:
- Run `pnpm exec intent list` from the REPOSITORY ROOT (not apps/web) to see available local skills.
- If a listed skill matches the task, run `pnpm exec intent load <package>#<skill>` before changing files.
- Use the loaded `SKILL.md` guidance while making the change.
- Monorepos: when working across packages, run the skill check from the workspace root and prefer the local skill for the package being changed.
- Multiple matches: prefer the most specific local skill for the package or concern you are changing; load additional skills only when the task spans multiple packages or concerns.
<!-- intent-skills:end -->

# @hr-event/web (staff panel, TanStack Start)

> Entry point. Root rules: [../../AGENTS.md](../../AGENTS.md). **Every rule is in [`guides/frontend/`](../../guides/README.md); read the guide for the layer you touch.**
> Enforced by `pnpm --filter @hr-event/web check:arch`, oxlint, `tsc`, Vitest and CI. Do not deviate from the folder architecture or the stack, no matter what the task seems to need.
> If something does not fit, stop and ask.

## The shape

Feature-based: thin `routes/`, self-contained `features/<f>/{api,components,types,stores}` with a barrel, `shared/` for everything cross-cutting,
one axios `apiClient` used only from `service.ts`. `features/events` is the reference. Full contract: [architecture](../../guides/frontend/architecture.md).

## Must-follow (details in the guides)

- Create features with `pnpm --filter @hr-event/web new:feature <name>`; never by hand. ([how to](../../guides/frontend/feature-modules.md))
- Stack is fixed (TanStack Start/Router/Query/Table v9, Zustand, axios, Zod, Tailwind v4, mcoli-ui). Nothing else without asking.
- Names and TypeScript/React style: [naming-and-style](../../guides/frontend/naming-and-style.md).
- API calls, `apiClient`, keys, queries, mutations, errors, SSR: [data-layer](../../guides/frontend/data-layer.md).
- Where state lives (Query, URL, Zustand, local): [state-management](../../guides/frontend/state-management.md).
- Routes, loaders, search params, guards: [routing](../../guides/frontend/routing.md). **Nothing under `dashboard/` ships without the auth guard.**
- UI: mcoli-ui components added only with `npx mcoli-ui@latest add <name>`, token classes only, light/dark, accessibility: [ui-mcoli](../../guides/frontend/ui-mcoli.md).
- Tests (Vitest + RTL + MSW): [testing](../../guides/frontend/testing.md). Security and performance: [security-a11y-performance](../../guides/frontend/security-a11y-performance.md).
- **Any TanStack code: load the shipped skill first** ([tanstack-skills](../../guides/frontend/tanstack-skills.md)): `pnpm exec intent list` from the repo root.

## Commands

```bash
pnpm --filter @hr-event/web dev            # :3000
pnpm --filter @hr-event/web check:arch     # architecture gate (also part of lint)
pnpm --filter @hr-event/web test
pnpm --filter @hr-event/web generate-routes
pnpm --filter @hr-event/web new:feature <name>
npx mcoli-ui@latest add <name>             # run in apps/web
```

## Known gaps (do not "fix" silently; ask)

Sign-in (issue #5) calls the real API (backend auth, #4); MSW mocks the network in unit tests only; no Playwright; `features/events` endpoints (`/v1/staff/event/...`) match the API's reference module.
