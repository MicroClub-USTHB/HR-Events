# Exceptions and status codes

## Hierarchy

Every typed error is a class extending `AppBaseException` (`src/app/exceptions/app.base.exception.ts`):
`module`, `statusCode` (number), `statusCodeKey` (string), `httpStatus`, optional `metadata`, `rawError`.

```ts
/** Raised when the requested event does not exist. @public */
export class EventNotFoundException extends AppBaseException {
  readonly module = "event";
  readonly statusCode = EnumEventStatusCodeError.notFound;
  readonly statusCodeKey = EnumEventStatusCodeError[this.statusCode];
  readonly httpStatus = HttpStatus.NOT_FOUND;

  constructor() {
    super("Event not found");
  }
}
```

- **One exception per file**, in `exceptions/`, named `<Module><Descriptor>Exception`.
- `statusCodeKey` is **always** the reverse lookup on the same enum member (never a hand-typed string).
- A status code is **never a numeric literal** in code: reference the enum member.
- A block the web reads to word refusals is defined in `@hr-event/contracts` and re-exported from the module's
  `enums/` file (e.g. `EnumEventStatusCodeError`), so the API and the web share one list.
- `module` equals the module folder name.
- Interpolated data goes in explicit constructor params stored in `metadata`, never concatenated user input in `message`.

## Who throws what

- **The domain throws** the typed exception of the subject that failed. Never `throw new Error`, never a Nest
  `NotFoundException`/`BadRequestException` from feature code.
- The subject decides the module: a missing event raises `EventNotFoundException` even from another module's domain.
  Never allocate a duplicate code in your block for another module's entity.
- **HTTP services, controllers, repositories throw nothing.** A controller does not `try/catch`.
- **A util maps and returns** an exception; the caller writes `throw`.
- Wrap unexpected errors: `throw new AppUnknownException(error)`. The cause rides in `rawError`, is logged for
  5xx, and is **never** serialised into the response.
- `httpStatus` is also the alerting switch (5xx are logged as errors). Choose it deliberately.

## Filters (registered in `AppModule`)

general (`@Catch()`, fallback 500) -> base-exception (every `AppBaseException`) -> http (framework `HttpException`,
e.g. unknown route) -> validation (`RequestValidationException`, adds `errors`). Nest evaluates them in reverse.

## Status codes

An enum file `enums/<m>.status-code.enum.ts` exports `Enum<Module>StatusCodeError`. Values are **5 digits**;
each enum owns one **hundred block**; members run contiguously from the block base; keys are camelCase.

| Range           | Owner                                                                                                                                                                                                                                                                                                                    |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `50000`-`50003` | `src/app` (`unknown`, `unauthorized`, `http`, `forbidden`)                                                                                                                                                                                                                                                               |
| `50100`         | `src/common/request` (`validation`)                                                                                                                                                                                                                                                                                      |
| `50200`-`50204` | `src/common/mcid` (`unavailable`, `badResponse`, `unauthorized`, `secretTampered`, `responseError`)                                                                                                                                                                                                                      |
| `51000`-`51007` | `modules/event` (`notFound`, `invalidDates`, `archived`, `phaseNotFound`, `phaseNameTaken`, `phaseInUse`, `phaseReorderInvalid`, `phaseListFull`)                                                                                                                                                                        |
| `51100`-`51102` | `modules/team` (`notFound`, `nameTaken`, `archived`)                                                                                                                                                                                                                                                                     |
| `51200`-`51213` | `modules/person` (`notFound`, `nameTaken`, `builtinLocked`, `archived`, `eventPersonNotFound`, `eventPersonAlreadyExists`, `eventPersonNotParticipant`, `eventPersonTeamEventMismatch`, `memberRequired`, `personNotFound`, `emailTaken`, `discordIdTaken`, `mismatchNotFound`, `mismatchAlreadyResolved`)               |
| `51300`-`51314` | `modules/workflow` (`notFound`, `stageNotFound`, `missingIntake`, `multipleIntakeStages`, `reviewRequired`, `stageHoldsEventPersons`, `workflowHoldsEventPersons`, `typeLocked`, `typeArchived`, `nameTaken`, `defaultAlreadyExists`, `stageReorderInvalid`, `decisionRequired`, `invalidTransition`, `sourceInvalid`)   |
| `51400`-`51415` | `modules/form` (`notFound`, `fieldNotFound`, `slugTaken`, `workflowRequired`, `archived`, `webhookNotLinked`, `fieldTypeDisabled`, `invalidFieldSet`, `notReadyToOpen`, `invalidStatusTransition`, `fieldReorderInvalid`, `schemaLocked`, `workflowEventMismatch`, `slugLocked`, `webhookSyncUnavailable`, `formClosed`) |
| `51500`-`51504` | `modules/submission` (`notFound`, `validation`, `formNotLinked`, `pullAlreadyRunning`, `importCsvInvalid`)                                                                                                                                                                                                               |
| `51600`-`51604` | `modules/checkin` (`notFound`, `revoked`, `wrongEvent`, `notAccepted`, `noAttendedStage`)                                                                                                                                                                                                                                |
| `51700`-`51701` | `modules/review` (`reasonRequired`, `ambiguousTarget`)                                                                                                                                                                                                                                                                   |
| `51800`-`51806` | `modules/email` (`notFound`, `unknownVariable`, `duplicateScope`, `noRecipients`, `sendTemplateMissing`, `sendNotFound`, `sendNotFailed`)                                                                                                                                                                                                                                                        |
| `51900`-`51907` | `modules/discord` (`notFound`, `notLinked`, `alreadyProvisioned`, `layoutNotFound`, `layoutNameTaken`, `mcidEndpointUnavailable`, `mcidForbidden`, `scheduledEventInvalidDates`)                                                                                                                                                                                        |
| `52000`-`52002` | `modules/auth` (`invalidState`, `noDashboardAccess`, `sessionExpired`)                                                                                                                                                                                                                                                   |
| `52100`-`52103` | `modules/staff` (`notFound`, `alreadyOnStaff`, `archived`, `memberRequired`)                                                                                                                                                                                                                                             |
| `52200` onward  | next feature (take the next free hundred)                                                                                                                                                                                                                                                                                |

Procedure:

1. **Reuse before adding**: look for an existing member that already means it; near-synonyms are waste.
2. Add a member to an existing block: append the next number, create the exception file.
3. New module: claim the next free hundred (this table is a snapshot; `check:arch` fails on duplicates,
   non-5-digit values and enums spanning two blocks). Update this table in the same change, and register the enum
   in `SwaggerStatusCodeEnums` (`src/configs/swagger.config.ts`) so the OpenAPI document lists it.
4. The number is a client-visible contract. Clients should key on `module` + `statusCodeKey`.
   Removing a member renumbers nothing silently: report it as a breaking change.

Enforced by `check:arch` (rules `exception`, `status-code`, `public-tag`, `naming`).
