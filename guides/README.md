# Engineering guides

The single source of truth for how this repository is built. Humans and AI assistants follow the same documents; checkers
and CI enforce what can be mechanical. **Read the guide for the layer you are touching before you change it.**

Start with [general/scope-and-spec.md](general/scope-and-spec.md) (what we build, what we do not) and
[general/principles.md](general/principles.md). How this ecosystem fits together: [general/ai-workflow.md](general/ai-workflow.md).

## Which guide for which task

| I am... | Read |
| --- | --- |
| deciding if a task is allowed | [general/scope-and-spec.md](general/scope-and-spec.md) |
| starting any change / finishing one | [general/principles.md](general/principles.md), [general/definition-of-done.md](general/definition-of-done.md) |
| committing, branching, opening a PR | [general/git-and-commits.md](general/git-and-commits.md) |
| running or interpreting checks | [general/quality-gates.md](general/quality-gates.md) |
| changing the AI setup, hooks, agents, guides | [general/ai-workflow.md](general/ai-workflow.md) |

### Backend (`apps/api`: NestJS 12 + Drizzle + PostgreSQL, repository pattern)

| I am... | Read |
| --- | --- |
| learning the layers and folder architecture | [backend/architecture.md](backend/architecture.md) |
| knowing which modules exist, how they depend on each other, and the flows | [backend/module-map.md](backend/module-map.md) |
| looking up a table, a column or the class diagram | [backend/data-model.md](backend/data-model.md) |
| looking up a platform endpoint or an MCID endpoint (existing or missing) | [backend/api-endpoints.md](backend/api-endpoints.md) |
| adding a module (the only way) | [backend/how-to-add-a-module.md](backend/how-to-add-a-module.md) |
| wiring Nest modules, DI | [backend/nest-wiring.md](backend/nest-wiring.md) |
| naming files/classes/identifiers | [backend/naming.md](backend/naming.md) |
| writing a repository or transaction | [backend/repository-pattern.md](backend/repository-pattern.md) |
| defining tables, migrations, queries | [backend/database-drizzle.md](backend/database-drizzle.md) |
| writing DTOs, validation, contracts | [backend/dto-validation.md](backend/dto-validation.md) |
| throwing errors, allocating status codes | [backend/exceptions-status-codes.md](backend/exceptions-status-codes.md) |
| adding endpoints, scopes, pagination, auth | [backend/http-routing.md](backend/http-routing.md) |
| code style, comments, `this.` rule | [backend/code-style.md](backend/code-style.md) |
| env variables and configs | [backend/config-env.md](backend/config-env.md) |
| deploying, database backup and operations | [backend/deployment-and-operations.md](backend/deployment-and-operations.md) |
| writing backend tests | [backend/testing.md](backend/testing.md) |
| anything touching access, data, secrets | [backend/security.md](backend/security.md) |

### Frontend (`apps/web`: TanStack Start, feature-based)

| I am... | Read |
| --- | --- |
| learning the architecture and stack | [frontend/architecture.md](frontend/architecture.md) |
| naming and code style | [frontend/naming-and-style.md](frontend/naming-and-style.md) |
| building a feature (the only way) | [frontend/feature-modules.md](frontend/feature-modules.md) |
| calling the API, queries, mutations, apiClient | [frontend/data-layer.md](frontend/data-layer.md) |
| deciding where state lives | [frontend/state-management.md](frontend/state-management.md) |
| routes, loaders, search params, guards | [frontend/routing.md](frontend/routing.md) |
| UI, mcoli-ui, tokens, theme, a11y | [frontend/ui-mcoli.md](frontend/ui-mcoli.md) |
| writing frontend tests | [frontend/testing.md](frontend/testing.md) |
| security, performance, check-in on phones | [frontend/security-a11y-performance.md](frontend/security-a11y-performance.md) |
| any TanStack code | [frontend/tanstack-skills.md](frontend/tanstack-skills.md) |

## Conventions of these documents

- Rules are stated as rules; "checked" means a script fails on violation. Examples show the right shape.
- Each rule has one home. Other files link to it instead of restating it.
- Tables of allocated things (status codes, scopes, env vars) live in one guide and are updated in the same change that
  allocates.
