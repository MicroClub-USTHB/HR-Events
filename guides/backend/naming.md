# Backend naming

## File names (strict)

```
<module>.<noun-or-action>[.<sub>].<role>.ts
```

- Every file under `src/` starts with its **module prefix**: `modules/event/**` -> `event.`,
  `common/pagination/**` -> `pagination.`, `app/**` -> `app.`, `router/**` -> `router.`.
  Exempt: `src/main.ts`, `src/configs/index.ts`. `src/configs/*.config.ts` are named for the config.
- A dot separates segments; a dash appears only **inside** one segment (`event.staff-list.request.dto.ts`).
- At most **four** name parts before the role (three for `*.interface.ts`).
- Folders are lowercase kebab-case; a folder holding a kind of file is plural (`domains/`, `utils/`).
- The role suffix is a **closed list**: `domain service repository controller guard strategy decorator
  interceptor filter middleware pipe processor indicator factory validation util queue cache dto module
  enum constant interface exception contract`, plus `.config` (only in `src/configs`) and `.table`
  (only in `modules/<m>/tables`). Anything else is invalid.

| Thing | File | Class / symbol |
| --- | --- | --- |
| domain | `domains/event.domain.ts` | `EventDomain` |
| HTTP service | `services/event.http.service.ts` | `EventHttpService` |
| repository | `repositories/event.repository.ts` | `EventRepository` |
| repository port | `interfaces/event.repository.interface.ts` | `IEventRepository` |
| controller | `controllers/event.staff.controller.ts` | `EventStaffController` (`<Module><Scope>Controller`, one file per scope) |
| modules | `event.repository.module.ts` / `.domain.module.ts` / `.http.module.ts` | `EventRepositoryModule`... |
| table | `tables/event.table.ts` | `eventTable` (camelCase, Drizzle `pgTable`) |
| request DTO | `dtos/request/event.create.request.dto.ts` | `EventCreateRequestSchema` + `EventCreateRequestDto` |
| response / shared DTO | `dtos/response/*.response.dto.ts`, `dtos/event.dto.ts` | `EventSchema` + `EventDto` |
| exception | `exceptions/event.not-found.exception.ts` | `EventNotFoundException` (one per file) |
| status codes | `enums/event.status-code.enum.ts` | `EnumEventStatusCodeError` |
| other enum | `enums/event.registration-status.enum.ts` | `EnumEventRegistrationStatus` |
| constants | `constants/event.constant.ts` | PascalCase consts |
| data shapes | `interfaces/event.interface.ts` | `IEvent` |
| util | `utils/event.util.ts` | `EventUtil` |

## Identifiers

| Kind | Rule | Example |
| --- | --- | --- |
| Class | PascalCase, module-prefixed | `EventDomain` |
| Interface / type | `I` + PascalCase (in `interfaces/`) | `IEvent`, `IEventRepository` |
| Enum | `Enum` + PascalCase; keys **and** string values camelCase | `EnumEventRegistrationStatus.draft` |
| Error-code enum | numeric values, `Enum<Module>StatusCodeError` | `notFound = 51000` |
| Constant (any kind) | PascalCase, never `UPPER_SNAKE` | `EventNameMaxLength` |
| Method / variable / field | camelCase | `findOneById` |
| Injected field | class name, lower first letter | `eventDomain` |
| DTO | `Schema` const + `Dto` type, named alike | `EventCreateRequestSchema` / `EventCreateRequestDto` |
| Drizzle table / columns | table `eventTable`; DB names `snake_case` | `startsAt` -> `starts_at` |

Method naming:

- Repository reads: `find*`; existence: `exists*` -> `Promise<boolean>`; a state check names the state (`isUsedById`).
- Domain / HTTP service reads: `get*`; lists name the audience and paging: `getListOffsetByStaff`.
- A method that runs inside a caller-owned transaction ends in `InTx` and takes `tx` first.
- A method that asserts a boolean state never returns a nullable row for the caller to truthiness-check.

## Case on the wire

Everything on the wire and in code is **camelCase**: DTO fields, query params, route params, JSON.
Database columns are `snake_case` (mapped by Drizzle), never leaked to the wire.

## Constants files

At most two per module: `constants/<m>.constant.ts` (what the module owns) and, only with a list
endpoint, `constants/<m>.list.constant.ts` (allow-lists, filter defaults). An empty constants file is a
defect. A data constant (list, map, threshold) never lives inside a class file.
