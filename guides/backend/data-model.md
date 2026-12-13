# Data model (phase 1)

The platform's own PostgreSQL database, defined with Drizzle in each module's `tables/` folder
([database-drizzle.md](database-drizzle.md)). Scope and vocabulary: [../general/scope-and-spec.md](../general/scope-and-spec.md). Module boundaries:
[module-map.md](module-map.md). The reference `event` table that exists today is adapted to this model by the events issue.

## Conventions

- Primary key `id uuid`, plus `created_at` and `updated_at` (`timestamptz`) on every table unless stated.
- A member is a **Discord ID stored as `text`**, with no foreign key and no copy of profile, roles or membership status.
- **References between modules are plain `uuid` columns with no database foreign key** (shown as `ref` below and dashed in the diagram); the owning
  domain validates them. Foreign keys (`fk`) exist only between tables of the same module.
- Nothing is hard-deleted across a module boundary: `archived_at` on events, teams, event staff, person types and forms.
- Enumerations are `text` columns with a check constraint, defined once as a TypeScript enum in the module.
- Queue tables (`registration_outbox`, `email_sends`) share one shape: `status`, `attempts`, `next_attempt_at`, `locked_until`, `idempotency_key`
  (unique), `last_error` (never a payload).
- No table for users, sessions, members (or their Discord roles), or the activity ledger (phase 2). Departments are a free-text label on `event_staff`, not a table.
  Access roles are this platform's own (S15, `access` module): they hold grants and Discord role **ids**, never a member's roles.

## Tables

### `event`

| Table    | Column                      | Type        | Notes                                                                |
| -------- | --------------------------- | ----------- | -------------------------------------------------------------------- |
| `events` | name, description, location | text        |                                                                      |
|          | starts_at, ends_at          | timestamptz | `ends_at >= starts_at` (domain-enforced; no SQL check)               |
|          | archived_at                 | timestamptz | nullable                                                             |
|          | created_by                  | text        | Discord ID of the creator; nullable, written by the auth module (S1) |

### `team`

| Table           | Column                         | Type        | Notes                                        |
| --------------- | ------------------------------ | ----------- | -------------------------------------------- |
| `teams`         | event_id                       | uuid ref    | `events.id`                                  |
|                 | name                           | text        | unique per event                             |
|                 | description                    | text        | what the team is about                       |
|                 | archived_at                    | timestamptz | nullable                                     |
| `team_comments` | team_id                        | uuid ref    | `teams.id` (validated by the domain)         |
|                 | author_discord_id, author_name | text        | who wrote it, and the name they went by then |
|                 | body                           | text        | at most 1000 characters                      |
|                 | created_at                     | timestamptz |                                              |

### `staff`

| Table         | Column      | Type        | Notes                                                       |
| ------------- | ----------- | ----------- | ----------------------------------------------------------- |
| `event_staff` | event_id    | uuid ref    | `events.id`                                                 |
|               | discord_id  | text        | the member, by reference only (MCID boundary rule 2), no FK |
|               | department  | text        | free-text label, not null, at most 100 characters           |
|               | archived_at | timestamptz | nullable                                                    |
|               |             |             | unique (`event_id`, `discord_id`)                           |

### `person`

| Table                        | Column                      | Type              | Notes                                                                                                                          |
| ---------------------------- | --------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `person_types`               | name                        | text              | unique; an expandable list HR and executives maintain; seeded: staff, participant, jury, mentor, guest, sponsor, partner       |
|                              | position                    | int               | display order                                                                                                                  |
|                              | is_builtin                  | boolean           | true for `staff` and `participant`: locked (not renamed, not archived) because the type rules key on them                      |
|                              | archived_at                 | timestamptz       | nullable; hidden from new workflows, existing ones keep working                                                                |
| `persons`                    | name                        | text              |                                                                                                                                |
|                              | email                       | text              | not null, stored lower-case, unique                                                                                            |
|                              | discord_id                  | text              | nullable, unique when present                                                                                                  |
|                              | organization                | text              | nullable; sponsors and partners send a representative                                                                          |
|                              | phone                       | text              | nullable                                                                                                                       |
| `event_persons`              | event_id                    | uuid ref          | `events.id`; the many-to-many link between a person and an event                                                               |
|                              | person_id                   | uuid fk           | `persons.id`                                                                                                                   |
|                              | type_id                     | uuid fk           | `person_types.id`; the person's type in this event                                                                             |
|                              | workflow_id                 | uuid ref          | `workflows.id`; its person type must equal `type_id`                                                                           |
|                              | stage_id                    | uuid ref          | current `workflow_stages.id`                                                                                                   |
|                              | team_id                     | uuid ref          | nullable; `teams.id` (at most one team per event; participants only)                                                           |
|                              | team_typed_name             | text              | what the person typed when they were matched to their team by similarity; null otherwise; cleared when HR moves them           |
|                              | source_submission_id        | uuid ref          | nullable; `submissions.id`                                                                                                     |
|                              | added_by                    | text              | nullable; Discord ID when HR added the person directly                                                                         |
|                              |                             |                   | unique (`event_id`, `person_id`)                                                                                               |
| `person_identity_mismatches` | kept_person_id              | uuid fk           | `persons.id`; the person kept (Discord ID match)                                                                               |
|                              | other_person_id             | uuid fk           | `persons.id`; the person the email pointed at                                                                                  |
|                              | event_id                    | uuid ref          | nullable; `events.id` where it was found                                                                                       |
|                              | source                      | text              | nullable; `submission` or `direct_add`                                                                                         |
|                              | first_seen_at, last_seen_at | timestamptz       | seeing the same unresolved pair again only moves `last_seen_at`                                                                |
|                              | resolved_at, resolved_by    | timestamptz, text | nullable; Discord ID of the HR member; resolved rows are kept. Unique (`kept_person_id`, `other_person_id`) while unresolved   |
|                              | dismissed                   | boolean           | default false; HR decided the two are different people: the pair (`kept_person_id`, `other_person_id`) is never recorded again |

### `workflow`

| Table               | Column          | Type     | Notes                                                                              |
| ------------------- | --------------- | -------- | ---------------------------------------------------------------------------------- |
| `workflows`         | event_id        | uuid ref | nullable; null means a **default workflow** other workflows can start from         |
|                     | name            | text     | unique per event                                                                   |
|                     | person_type_id  | uuid ref | exactly one type; locked once event persons exist                                  |
|                     | is_default      | boolean  | at most one default per person type                                                |
| `workflow_stages`   | workflow_id     | uuid fk  | `workflows.id`                                                                     |
|                     | name            | text     | free                                                                               |
|                     | kind            | text     | `intake`, `review`, `accepted`, `waitlisted`, `rejected`, `checkpoint`, `attended` |
|                     | position        | int      | unique per workflow                                                                |
| `stage_transitions` | event_person_id | uuid ref | `event_persons.id`                                                                 |
|                     | from_stage_id   | uuid     | nullable                                                                           |
|                     | to_stage_id     | uuid     |                                                                                    |
|                     | actor           | text     | Discord ID, or `system` for intake                                                 |
|                     | reason          | text     | nullable; append-only, no `updated_at`                                             |

### `form`

| Table         | Column             | Type        | Notes                                                                                                                                                                     |
| ------------- | ------------------ | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `forms`       | event_id           | uuid ref    | `events.id`                                                                                                                                                               |
|               | workflow_id        | uuid ref    | required for `registration`, optional otherwise                                                                                                                           |
|               | purpose            | text        | `registration` or `other` (feedback, survey ...)                                                                                                                          |
|               | name, description  | text        |                                                                                                                                                                           |
|               | slug               | text        | unique; the public URL segment                                                                                                                                            |
|               | status             | text        | `draft`, `open`, `closed`                                                                                                                                                 |
|               | webhook_id         | text        | nullable; MCID inbound webhook id                                                                                                                                         |
|               | webhook_secret_enc | text        | nullable; AES-256-GCM ciphertext, never logged or returned                                                                                                                |
|               | webhook_gone_at    | timestamptz | nullable; first MCID 410 Gone (kept on later 410s), cleared on relink/sync; the outbox holds the form's rows meanwhile                                                    |
|               | archived_at        | timestamptz | nullable                                                                                                                                                                  |
| `form_fields` | form_id            | uuid fk     | `forms.id`                                                                                                                                                                |
|               | key                | text        | unique per form; the Discord ID field has the reserved key `discord_id`                                                                                                   |
|               | type               | text        | `short_text`, `long_text`, `single_choice`, `multiple_choice`, `dropdown`, `email`, `phone`, `url`, `number`, `date`, `yes_no`, `team`; `file` is disabled                |
|               | label, help_text   | text        |                                                                                                                                                                           |
|               | required           | boolean     |                                                                                                                                                                           |
|               | options            | jsonb       | choices for the choice types                                                                                                                                              |
|               | settings           | jsonb       | constraints, by type: `minLength`/`maxLength` (texts), `min`/`max`/`integer` (number), `min`/`max` as `YYYY-MM-DD` (date); null when none; locked once the form is opened |
|               | position           | int         |                                                                                                                                                                           |

### `submission`

| Table                 | Column                                                                       | Type        | Notes                                                              |
| --------------------- | ---------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------ |
| `submissions`         | form_id                                                                      | uuid ref    | `forms.id`                                                         |
|                       | mcid_submission_id                                                           | text        | unique; makes the pull idempotent                                  |
|                       | client_ref                                                                   | text        | unique; carried in the payload so a lost response cannot duplicate |
|                       | received_at, ingested_at                                                     | timestamptz |                                                                    |
|                       | submitter_email, submitter_discord_id                                        | text        | nullable; used for matching                                        |
|                       | event_person_id                                                              | uuid ref    | nullable; `event_persons.id`                                       |
|                       | is_current                                                                   | boolean     | newest per person and form                                         |
| `answers`             | submission_id                                                                | uuid fk     | `submissions.id`                                                   |
|                       | field_key                                                                    | text        |                                                                    |
|                       | value                                                                        | jsonb       | event data, readable only with `events.responses.read`             |
| `ingest_cursors`      | form_id                                                                      | uuid ref    | unique                                                             |
|                       | cursor                                                                       | text        | opaque MCID cursor                                                 |
|                       | last_pulled_at                                                               | timestamptz |                                                                    |
|                       | last_error                                                                   | text        | nullable                                                           |
| `registration_outbox` | form_id                                                                      | uuid ref    |                                                                    |
|                       | payload                                                                      | jsonb       | answers plus `client_ref`; signed at send time                     |
|                       | idempotency_key, status, attempts, next_attempt_at, locked_until, last_error |             | queue shape                                                        |
|                       | sent_at                                                                      | timestamptz | nullable                                                           |

### `checkin`

| Table       | Column          | Type        | Notes                                                      |
| ----------- | --------------- | ----------- | ---------------------------------------------------------- |
| `qr_tokens` | event_person_id | uuid ref    | unique while active; `event_persons.id`; revoked rows kept |
|             | event_id        | uuid ref    | the token is bound to one event                            |
|             | token           | text        | unique; 32 random bytes, base64url, **no personal data**   |
|             | issued_at       | timestamptz |                                                            |
|             | checked_in_at   | timestamptz | nullable; set by one conditional update                    |
|             | checked_in_by   | text        | nullable; Discord ID of the scanner                        |
|             | revoked_at      | timestamptz | nullable; set when a token is reissued                     |

### `review`

| Table              | Column          | Type        | Notes                                  |
| ------------------ | --------------- | ----------- | -------------------------------------- |
| `review_decisions` | event_id        | uuid ref    |                                        |
|                    | event_person_id | uuid ref    |                                        |
|                    | submission_id   | uuid ref    | nullable                               |
|                    | outcome         | text        | `accepted`, `waitlisted`, `rejected`   |
|                    | reason          | text        | nullable; append-only, no `updated_at` |
|                    | source          | text        | `review` or `direct_add`               |
|                    | decided_by      | text        | Discord ID                             |
|                    | decided_at      | timestamptz |                                        |

### `email`

| Table                     | Column                                                                       | Type        | Notes                                                                                                     |
| ------------------------- | ---------------------------------------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------- |
| `email_templates`         | event_id                                                                     | uuid ref    | nullable; null is the shared default                                                                      |
|                           | person_type_id                                                               | uuid ref    | nullable; null applies to every type                                                                      |
|                           | kind                                                                         | text        | `accepted`, `waitlisted`, `rejected`                                                                      |
|                           | subject, body                                                                | text        | fixed `{{variables}}` only, no scripting                                                                  |
|                           | updated_by                                                                   | text        | Discord ID                                                                                                |
|                           |                                                                              |             | unique (`event_id`, `person_type_id`, `kind`); lookup order: event + type, event, default + type, default |
| `email_template_versions` | template_id                                                                  | uuid ref    | validated by the domain; deleted with the template                                                        |
|                           | subject, body, saved_by                                                      | text        | one row per create, edit and restore (`saved_by` is a Discord ID)                                         |
| `email_sends`             | event_id, event_person_id                                                    | uuid ref    |                                                                                                           |
|                           | kind                                                                         | text        |                                                                                                           |
|                           | template_id                                                                  | uuid        | the template version used                                                                                 |
|                           | recipient_email                                                              | text        | snapshot at queue time                                                                                    |
|                           | idempotency_key, status, attempts, next_attempt_at, locked_until, last_error |             | queue shape; the key is event person + kind                                                               |
|                           | sent_at                                                                      | timestamptz | nullable                                                                                                  |
|                           | created_by                                                                   | text        | Discord ID of the HR member who confirmed the send                                                        |

### `discord`

| Table                      | Column             | Type        | Notes                                                                                                                                                                                                                               |
| -------------------------- | ------------------ | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `event_discord`            | event_id           | uuid ref    | unique; **no row means the event has no Discord**                                                                                                                                                                                   |
|                            | guild_id           | text        | a human created the server and invited the bot                                                                                                                                                                                      |
|                            | invite_url         | text        | nullable                                                                                                                                                                                                                            |
|                            | category_id        | text        | nullable; the first category provisioning created                                                                                                                                                                                   |
|                            | scheduled_event_id | text        | nullable                                                                                                                                                                                                                            |
|                            | resources          | jsonb       | ids of the categories, their channels and the roles created so far (`{ categories: [{ name, id, channels: [{ name, id, type }] }], roles: [{ name, id }] }`); a retry skips what exists, even after MCID forgot the idempotency key |
|                            | provisioned_at     | timestamptz | nullable; set once provisioning finished                                                                                                                                                                                            |
| `discord_layout_templates` | name               | text        | unique                                                                                                                                                                                                                              |
|                            | definition         | jsonb       | `{ categories: [{ name, channels: [{ name, type }] }], roles: [{ name, color? }] }`; up to 10 categories, 50 channels each and 200 in total; `{event}` in a name becomes the event name                                             |
|                            | updated_by         | text        | Discord ID                                                                                                                                                                                                                          |

## Class diagram

Solid arrows are foreign keys inside a module; dashed arrows are plain-`uuid` references across modules.

```mermaid
classDiagram
    direction LR

    class Event {
        +uuid id
        +text name
        +text description
        +text location
        +timestamptz startsAt
        +timestamptz endsAt
        +timestamptz archivedAt
        +text createdBy
    }
    class Team {
        +uuid id
        +uuid eventId
        +text name
        +text description
        +timestamptz archivedAt
    }
    class EventStaff {
        +uuid id
        +uuid eventId
        +text discordId
        +text department
        +timestamptz archivedAt
    }
    class PersonType {
        +uuid id
        +text name
        +int position
        +bool isBuiltin
        +timestamptz archivedAt
    }
    class Person {
        +uuid id
        +text name
        +text email
        +text discordId
        +text organization
        +text phone
    }
    class EventPerson {
        +uuid id
        +uuid eventId
        +uuid personId
        +uuid typeId
        +uuid workflowId
        +uuid stageId
        +uuid teamId
        +uuid sourceSubmissionId
        +text addedBy
    }
    class Workflow {
        +uuid id
        +uuid eventId
        +text name
        +uuid personTypeId
        +bool isDefault
    }
    class WorkflowStage {
        +uuid id
        +uuid workflowId
        +text name
        +StageKind kind
        +int position
    }
    class StageTransition {
        +uuid id
        +uuid eventPersonId
        +uuid fromStageId
        +uuid toStageId
        +text actor
        +text reason
    }
    class Form {
        +uuid id
        +uuid eventId
        +uuid workflowId
        +FormPurpose purpose
        +text name
        +text slug
        +FormStatus status
        +text webhookId
        +text webhookSecretEnc
        +timestamptz webhookGoneAt
        +timestamptz archivedAt
    }
    class FormField {
        +uuid id
        +uuid formId
        +text key
        +FieldType type
        +text label
        +bool required
        +jsonb options
        +int position
    }
    class Submission {
        +uuid id
        +uuid formId
        +text mcidSubmissionId
        +text clientRef
        +timestamptz receivedAt
        +text submitterEmail
        +text submitterDiscordId
        +uuid eventPersonId
        +bool isCurrent
    }
    class Answer {
        +uuid id
        +uuid submissionId
        +text fieldKey
        +jsonb value
    }
    class IngestCursor {
        +uuid id
        +uuid formId
        +text cursor
        +timestamptz lastPulledAt
        +text lastError
    }
    class RegistrationOutbox {
        +uuid id
        +uuid formId
        +jsonb payload
        +text idempotencyKey
        +QueueStatus status
        +int attempts
        +timestamptz nextAttemptAt
    }
    class QrToken {
        +uuid id
        +uuid eventPersonId
        +uuid eventId
        +text token
        +timestamptz issuedAt
        +timestamptz checkedInAt
        +text checkedInBy
        +timestamptz revokedAt
    }
    class ReviewDecision {
        +uuid id
        +uuid eventId
        +uuid eventPersonId
        +uuid submissionId
        +DecisionOutcome outcome
        +text reason
        +DecisionSource source
        +text decidedBy
        +timestamptz decidedAt
    }
    class EmailTemplate {
        +uuid id
        +uuid eventId
        +uuid personTypeId
        +EmailKind kind
        +text subject
        +text body
        +text updatedBy
    }
    class EmailSend {
        +uuid id
        +uuid eventId
        +uuid eventPersonId
        +EmailKind kind
        +uuid templateId
        +text recipientEmail
        +text idempotencyKey
        +QueueStatus status
        +int attempts
        +timestamptz sentAt
    }
    class EventDiscord {
        +uuid id
        +uuid eventId
        +text guildId
        +text inviteUrl
        +text categoryId
        +text scheduledEventId
        +jsonb resources
        +timestamptz provisionedAt
    }
    class DiscordLayoutTemplate {
        +uuid id
        +text name
        +jsonb definition
        +text updatedBy
    }

    class StageKind {
        <<enumeration>>
        intake
        review
        accepted
        waitlisted
        rejected
        checkpoint
        attended
    }
    class FormPurpose {
        <<enumeration>>
        registration
        other
    }
    class FormStatus {
        <<enumeration>>
        draft
        open
        closed
    }
    class FieldType {
        <<enumeration>>
        short_text
        long_text
        single_choice
        multiple_choice
        dropdown
        email
        phone
        url
        number
        date
        yes_no
        team
    }
    class DecisionOutcome {
        <<enumeration>>
        accepted
        waitlisted
        rejected
    }
    class DecisionSource {
        <<enumeration>>
        review
        direct_add
    }
    class EmailKind {
        <<enumeration>>
        accepted
        waitlisted
        rejected
    }
    class QueueStatus {
        <<enumeration>>
        pending
        processing
        sent
        failed
    }

    Person "1" --> "0..*" EventPerson : takes part in
    PersonType "1" --> "0..*" EventPerson : type
    Workflow "1" --> "1..*" WorkflowStage : stages
    Form "1" --> "0..*" FormField : fields
    Submission "1" --> "0..*" Answer : answers

    EventPerson ..> Event : eventId
    EventPerson ..> Workflow : workflowId
    EventPerson ..> WorkflowStage : stageId
    EventPerson ..> Team : teamId
    EventPerson ..> Submission : sourceSubmissionId
    Team ..> Event : eventId
    Workflow ..> Event : eventId
    Workflow ..> PersonType : personTypeId
    StageTransition ..> EventPerson : eventPersonId
    Form ..> Event : eventId
    Form ..> Workflow : workflowId
    Submission ..> Form : formId
    Submission ..> EventPerson : eventPersonId
    IngestCursor ..> Form : formId
    RegistrationOutbox ..> Form : formId
    QrToken ..> EventPerson : eventPersonId
    ReviewDecision ..> EventPerson : eventPersonId
    ReviewDecision ..> Submission : submissionId
    EmailTemplate ..> Event : eventId
    EmailTemplate ..> PersonType : personTypeId
    EmailSend ..> EventPerson : eventPersonId
    EmailSend ..> EmailTemplate : templateId
    EventDiscord ..> Event : eventId

    EventStaff ..> Event : eventId
    WorkflowStage ..> StageKind
    Form ..> FormPurpose
    Form ..> FormStatus
    FormField ..> FieldType
    ReviewDecision ..> DecisionOutcome
    ReviewDecision ..> DecisionSource
    EmailTemplate ..> EmailKind
    EmailSend ..> QueueStatus
    RegistrationOutbox ..> QueueStatus
```

## Planned tables: HR feedback round (S15-S19, owner 7 Dec 2026)

Not built yet; each issue adds its tables here in detail when it lands (issues 21-25 in [../../issues/README.md](../../issues/README.md)).

| Module | Table | Holds |
| --- | --- | --- |
| `access` (S15) | `access_roles` | key, name, layer (`club` / `event`), locked (Executive), archived_at |
| `access` | `access_role_grants` | role, area, level; unique (role, area) |
| `access` | `access_discord_role_mappings` | Discord role id (text, a reference), club role; unique per Discord role |
| `access` | `access_overrides` | event, Discord ID, area, level (`none` allowed); unique (event, Discord ID, area) |
| `staff` | `event_staff.role_id` | new nullable column: the event role given by invitation |
| `audit` (S16) | `audit_entries` | occurred_at, actor Discord ID (null = system), actor role keys, action, target type and id, event, changed field names, non-personal metadata; append-only (a trigger refuses `UPDATE` and `DELETE`) |
| `form` (S18) | `form_sections` | form, title, description, position, after action (`next` / `goto` / `submit`), goto section; `form_fields` gains `section_id` and position becomes unique per section; option routing in `form_fields.settings` |
| `agenda` (S19) | `agenda_items` | event, title, place, planned / scheduled / done times, status, next prompt time, audience (jsonb), quota, per-person tracking flag, responsible Discord IDs |
| `agenda` | `agenda_marks` | item, event person or staff record, `received` / `missed`, reason, who and when; unique per item and target |
| `event-log` (S19) | `event_log_entries`, `event_log_tags` | entries (kind, body, item, author or system, note edits) and their tags (event person, staff, team, department, person type) |
| `agenda` | `notifications`, `notification_outbox` | in-platform prompts per member; Discord DM queue (queue shape above) |

`audit_entries` is **not** the phase 2 activity ledger. Neither audit entries nor event logs hold answer values.

## Invariants the tables cannot express (enforced by the domains)

- One `intake` stage per workflow; at least one `review` stage in workflows for `staff` and `participant`; a stage holding event persons is not deleted; a workflow's
  type is locked once it holds event persons; an event person's workflow must be of the event person's type.
- A `staff` event person must be a club member (checked through MCID); only `participant` event persons are in a team (no other type, `staff` included); one team per event person.
- An event staff record is unique per event and Discord ID, its member is a club member (checked through MCID when it is created), it stores no profile data and
  an archived record is not edited.
- An event person reaches `accepted`, `waitlisted` or `rejected` only through a `review_decisions` row, and every stage change writes `stage_transitions`.
- Check-in only for an event person at an `accepted` (or later) stage; the QR token is bound to one event.
- The Discord ID of a person is never verified or confirmed in phase 1; it is stored as typed (confirmation is phase 2, with the ledger).
- Answers and the matching of a typed Discord ID never reach MCID except through the webhook the form is mirrored to.
