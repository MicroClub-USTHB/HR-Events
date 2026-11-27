// UI shape of an event person: a global person in one event (scope S5). The wire shape (EventPersonDto)
// lives in @hr-event/contracts.
export interface EventPerson {
  /** The event person's id (the API calls it eventPersonId). */
  id: string
  personId: string
  eventId: string
  typeId: string
  workflowId: string
  stageId: string
  teamId: string | null
  /** What the person typed when they were matched to their team by similarity; null otherwise. */
  teamTypedName: string | null
  /** The form answer this person came from; null for someone HR added by hand. */
  sourceSubmissionId: string | null
  name: string
  email: string
  discordId: string | null
  organization: string | null
  phone: string | null
  /** The person has an unresolved identity mismatch, whichever event found it (issue #61). */
  hasUnresolvedMismatch: boolean
}

// One side of an identity mismatch. `eventPersonId` is null when that person is not in this event:
// that side is read-only here (an edit needs an event person).
export interface MismatchSide {
  personId: string
  eventPersonId: string | null
  name: string
  email: string
  discordId: string | null
  organization: string | null
}

// An unresolved identity mismatch: the email matched one person and the Discord ID another.
export interface PersonMismatch {
  id: string
  keptPerson: MismatchSide
  otherPerson: MismatchSide
}

// The list state of the People tab; it lives in the URL, owned by the route.
export interface PeopleFilters {
  page: number
  pageSize: number
  search?: string
  teamId?: string
  personTypeId?: string
}

// The query of GET /v1/staff/person/list: one event, its filters and the page. Internal (not in the barrel).
export type PeopleListParams = PeopleFilters & { eventId: string }

// An edit sends only the fields that changed; `null` clears an optional field.
export interface UpdatePersonInput {
  name?: string
  email?: string
  organization?: string | null
  phone?: string | null
  discordId?: string | null
}

// A team or a person type, as the People tab needs it. The route reads both lists from their own
// features and hands them over (a feature never imports another).
export interface PeopleOption {
  id: string
  name: string
}

// A failed call put into words: `message` for an alert, `fields` for messages under form fields (by field name).
export interface PersonError {
  message: string
  fields: Partial<Record<string, string>>
}

// A workflow and its stages in order, as the overview's headcount needs them (the route reads them from the
// workflows feature).
export interface SummaryWorkflow {
  id: string
  name: string
  stages: PeopleOption[]
}
