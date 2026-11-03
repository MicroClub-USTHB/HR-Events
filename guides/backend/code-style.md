# Backend code style

Mechanical style. Naming is [naming.md](naming.md); layer placement is [architecture.md](architecture.md).
Prettier (4 spaces, single quotes, trailing commas, arrow parens avoided) and oxlint run in CI: do not
fight the formatter.

## Idiomatic Nest, no hand-rolled substitutes

Use modules, DI, guards, pipes, filters, decorators, lifecycle hooks. If Nest provides it, a hand-rolled
version is a defect: no service locator, no manual `new` of an injectable (a pipe or exception built
in-line is fine), no bare `@UseGuards` where a feature decorator exists.

## Imports

- **Path aliases only**: `@app/* @common/* @configs/* @migration/* @modules/* @router/* @test/* @testint/*` (from `tsconfig.json` `paths`,
  the single source; Vitest and SWC read it). A `./` or `../` import is a defect, even inside a module.
- Alias specifiers carry **no extension**.
- Native ESM: `import type` for type-only imports; **value imports for classes Nest injects**.
- Node built-ins use `node:` (`node:crypto`). Randomness comes from `node:crypto`, never `Math.random`.
- No default exports except `src/configs/*.config.ts`.
- Order is free (Prettier/oxlint do not sort); keep related imports grouped.

## Class layout

- Private (and protected) methods are declared **above** the public ones, directly under the constructor.
- Constructor injection only; `private readonly` fields named after the class.

## A `this.` call lands in a `const` first

A call rooted at `this` (`this.repo.find()`, `this.util.map(x)`) is assigned to a `const` before the value is
used: not an argument, not an object-literal value, not a condition, not part of a compound expression, not a
`throw` operand.

Allowed (the call is the whole expression): `return this.x()`, `return await this.x()`, an expression
statement, `const row = await this.repo.find()`, an arrow whose whole body is the call
(`rows.map(row => this.map(row))`), an array element (`Promise.all([this.a(), this.b()])`).

```ts
const event = await this.eventRepository.findOneById(id);   // good
if (!event) { throw new EventNotFoundException(); }
return { data: this.eventUtil.mapDto(event) };               // bad: call inside an object literal
const data = this.eventUtil.mapDto(event); return { data };  // good
```

Reviewer agents check this (no linter can).

## Concurrency

Two or more independent `await`s in one scope run in a single `Promise.all([...])`. Sequential awaits are
only for real dependencies, writes that must not happen if an earlier step throws, or code already inside
`withTransaction`.

## Strings and types

- `+` never joins strings: a template literal for fragments; a `{token}` pattern for placeholders.
- Never mirror a type that already has a name: import it (`IEvent`, `EventDto`) and `Pick`/`Omit` it.
- Strict TS: no `any` (use `unknown` and narrow), no non-null `!`, no `as` casts unless narrowing is impossible
  (a cast needs the reason obvious from the line). Explicit return types on exported functions and methods.
- Null-safety: model absence as `T | null` at repository boundaries, `undefined` for optional inputs; never
  return `unknown`/`Record<string, unknown>` from a public method.

## Comments

- **Default zero comments.** Types, names and structure are the contract. Inline `//` is rare: only what a
  reader cannot see from the statement and that causes damage when missed.
- Comments state the final state in present tense. No history, no decisions, no changelog.
- JSDoc is optional one-liners on classes, and **required with `@public`** on every export of `*.dto.ts`,
  `*.enum.ts`, `*.exception.ts`, `*.constant.ts`, `*.contract.ts`, `*.decorator.ts` (first line says what the
  symbol is, then `@public`). No other export carries `@public`.
- Banned JSDoc tags: `@param @returns @example @template @throws @remarks`. Banned markers: `@note`, `NOTE`,
  `XXX`, `HACK`. `TODO`/`FIXME` are allowed work markers.

## Logging and errors

- Nest `Logger` only. `console.*` is an error.
- Log failures with ids, never with row contents or personal data. 5xx only are logged as errors by the filters.
- Never swallow an error; wrap and rethrow typed.

## Dependencies

Adding a dependency needs a reason in the PR. Do not add anything outside the stack; `check:arch` rejects known
alternatives (Prisma, TypeORM, Mongoose, Redis/Bull, class-validator, Joi, lodash, moment, passport...).
Use stdlib first (`node:*`, `Intl`, `structuredClone`).
