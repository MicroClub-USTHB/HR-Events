# Repository pattern

The repository is the **persistence port** of one table (or one aggregate it owns). It is data access
and nothing else. See [architecture.md](architecture.md) for where it sits.

## Rules

1. **Data access only.** Drizzle queries, `where`, `orderBy`, limit/offset. No business rules, no HTTP concepts.
2. **Own table only.** It issues statements against the table it owns. Another feature's rows are reached
   through that feature's **domain**, composed by *your* domain. A repository never injects or calls another
   repository, same feature or not.
3. **Injects `DatabaseService` as a class** (no `@Inject`, no token) and, when it pages, `PaginationService`.
   It reaches the database only through `this.databaseService.client` (or `tx` in an `*InTx` method).
4. **Returns rows or `I*` shapes or primitives.** Never a DTO. `IEvent` is `InferSelectModel<typeof eventTable>`:
   one named type, no hand-written mirror.
5. **It MAY receive a request DTO** when nothing between the controller and the write derived or changed it
   (`create(dto: EventCreateRequestDto)` -> `.values(dto)`). The moment a layer merges/computes/validates the
   input into another shape, that shape is an `I*` type and the repository takes it instead. A DTO-typed
   parameter promises "nothing happened to this on the way down", so that must be true.
6. **Reads vs forwards is visible in the signature**: a method that reads fields destructures them in the
   parameter list; a method that hands the shape on untouched takes it whole (`dto`).
7. **Normalise `null`/`undefined` filters here**, never in the caller.
8. **Throws nothing.** A missing row is `null`; the domain decides that it is `EventNotFoundException`.
9. **It `implements I<Feature>Repository`** (`interfaces/<f>.repository.interface.ts`, separate file from the class).
10. **No relational query API** (`db.query.x.findMany`). Use the SQL-like builder (`select().from().where()`).
11. `ConfigService` only for the mechanics of the write itself (a batch size). A value that expresses a business
    decision arrives as a parameter from the domain.
12. **No logging of row contents** (they may hold personal data). Log ids at most.

## Shape

```ts
@Injectable()
export class EventRepository implements IEventRepository {
    constructor(
        private readonly databaseService: DatabaseService,
        private readonly paginationService: PaginationService,
    ) {}

    async findOneById(id: string): Promise<IEvent | null> {
        const rows = await this.databaseService.client
            .select()
            .from(eventTable)
            .where(eq(eventTable.id, id))
            .limit(1);

        return rows[0] ?? null;
    }
}
```

Paging reads data and total **concurrently** (`Promise.all`) and returns
`paginationService.toResponse(data, total, { page, pageSize })` (see [http-routing.md](http-routing.md)).

## Transactions

- One repository, one table, one statement: no transaction.
- A multi-step write on **this repository's own table** may open `this.databaseService.withTransaction` inside the repository.
- A write that touches **more than one repository** is opened by the **domain** (`DatabaseService` is injected
  into a domain *only* to call `withTransaction`; a domain never queries). The domain passes `tx` into each
  `*InTx` method:

```ts
await this.databaseService.withTransaction(async tx => {
    const event = await this.eventRepository.createInTx(tx, dto);
    await this.formRepository.createDefaultInTx(tx, event.id);
});
```

- A method that joins a caller's transaction is named `*InTx` and takes `tx: IDatabaseTransactionClient` first.
  A method without that suffix takes no `tx` and never reads one.

## Unique and conflict handling

Map database errors in the **domain** with `DatabaseUtil.isUniqueViolation(error)` and throw the module's typed
exception. The repository lets the driver error propagate untouched.

## Anti-patterns (each is a defect)

- A repository importing a domain, service, exception, DTO of response kind or another repository.
- A domain building a `where` clause or calling `databaseService.client`.
- An HTTP service importing a repository.
- Returning `EventDto` from a repository.
- `select()` with no `where` on a large table without paging.
- Soft-deleting by deleting rows: use `archived_at`, as the spec's events are archived, not deleted.

Enforced by `check:arch` (rules `layer`, `repository`, `database`, `cross-module`).
