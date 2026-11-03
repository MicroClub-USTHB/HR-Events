# DTOs and validation (zod)

Transport shapes are **zod schemas**. A DTO file exports the schema and the type inferred from it.

```ts
/** Validates the body for creating an event. @public */
export const EventCreateRequestSchema = z.object({ ... });
/** Body for creating an event. @public */
export type EventCreateRequestDto = z.infer<typeof EventCreateRequestSchema>;
```

## Rules

1. **One schema + its `Dto` type per file**, named alike. `dtos/request/<m>.<concern>.request.dto.ts`,
   `dtos/response/<m>.<concern>.response.dto.ts`, `dtos/<m>.dto.ts` (shared/canonical shape, used for the
   response of one entity). A file in `dtos/request/` must end `.request.dto.ts`; the direction segment is mandatory.
2. Build variants with zod combinators (`.extend`, `.pick`, `.omit`, `.partial`), never copy fields.
3. Every export carries JSDoc with `@public` (knip/kit-surface tag).
4. **Validate at the boundary, in the controller decorators**, never inside services:
   `@Body({ schema })`, `@Query({ schema })`, `@Param({ schema })` imported from
   `@common/request/decorators/request.decorator`. Never import Nest's `Body/Query/Param` in a controller.
5. Failures throw `RequestValidationException` (status `50100`, HTTP 422) with `{ path, message }[]`; the
   `AppValidationFilter` adds them as `errors`. A route can ask for another status with
   `{ schema, httpStatus }` (the Discord and person modules answer 400, as their issues say).
6. Transform at the schema: dates (`z.iso.datetime().transform(v => new Date(v))`), booleans from query strings
   (`z.enum(['true','false']).transform(...)`), coercion for numbers (`z.coerce.number()`). The domain then
   receives real types.
7. Trim strings, bound lengths (constants in `constants/<m>.constant.ts`), never accept unbounded input.
   Whitelisting is implicit: zod objects strip unknown keys; use `.strict()` where unknown keys must be an error.
8. A request DTO may travel unchanged down to the repository (see [repository-pattern.md](repository-pattern.md)).
   A **response DTO never appears in a domain or repository signature**: the HTTP service builds it.
9. Ids in routes are `z.uuid()`.

## Wire contract with the web app

The wire type of anything the web app consumes lives in `packages/contracts` (dependency-free, compiled).
The API's response DTO must be **assignable** to the contract; each such pair has a parity spec:

```ts
expectTypeOf<EventDto>().toExtend<ContractEventDto>();
```

Changing a field means changing the contract, the zod schema, the web mapper and the parity spec together.
Enums on the API side are string enums (`Enum` prefix); the contract uses the equivalent literal union.

## Response envelopes

- Success: `{ data: T }` (`IResponseReturn<T>`).
- Paginated: `{ data: T[], total, page, pageSize }` (`IResponsePaginationReturn<T>`), from `PaginationService.toResponse`.
- Error: `{ statusCode, statusCodeKey, module, message, metadata?, errors? }`, produced only by the filters.
- Controllers return these shapes directly; there is no response interceptor.
