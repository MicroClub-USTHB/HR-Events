# Definition of done

A change is done only when **all** apply. The agent or developer ticks them honestly.

## Always

- [ ] In scope: maps to a phase-1 spec ID (or is infrastructure/tooling the owner asked for); no phase 2/3 work.
- [ ] Follows the relevant guides ([README](../README.md) index); no new library outside the stack.
- [ ] `pnpm check:ai && pnpm format:check && pnpm turbo run lint typecheck test test:int build` passes (output read, not assumed).
- [ ] New behaviour has tests written first; a bug fix has a regression test; no test weakened or deleted to pass.
- [ ] No secrets, personal data, `console.*`, commented-out code, `TODO` without a reason.
- [ ] Docs updated where behaviour/tables changed (guides, `AGENTS.md` env table, status-code table, `.env.example`).
- [ ] Commit message follows [git-and-commits.md](git-and-commits.md); no attribution lines; not committed unless asked.

## Backend change

- [ ] Layers respected (controller -> HTTP service -> domain -> repository); no layer reaches past its neighbour.
- [ ] Typed exceptions with a status-code member (5 digits, correct block); no raw Nest exceptions.
- [ ] Request validated by a zod schema in the decorator; response DTO assignable to the contract.
- [ ] Migration generated and committed when tables changed; never edited after applied.
- [ ] Module wiring changed -> app **booted** and a route called (or e2e spec passes).
- [ ] Endpoint is default-deny; the permission it needs is named; privacy rules (answers, QR) respected.

## Frontend change

- [ ] Created via `new:feature`; feature self-contained; routes thin; barrel exports only the public API.
- [ ] Data through `apiClient` in `service.ts` only; mapping in `mappers.ts`; keys from the factory.
- [ ] UI from `Mc*` components and token classes; light and dark both look right; loading/empty/error states exist.
- [ ] Keyboard and screen-reader basics (labels, focus, roles); works at phone width.
- [ ] TanStack code written after loading the matching Intent skill.
