// Wire shapes of a Person and of their EventPerson link in one event (spec
// "Data model"): camelCase, person fields copied flat on the event person.
export interface PersonDto {
  id: string
  name: string
  email: string
  discordId: string | null
  organization: string | null
  phone: string | null
}

export interface EventPersonDto {
  eventPersonId: string
  personId: string
  eventId: string
  typeId: string
  workflowId: string
  stageId: string
  teamId: string | null
  /** What the person typed when they were matched to this team by similarity; null otherwise. */
  teamTypedName: string | null
  sourceSubmissionId: string | null
  addedBy: string | null
  name: string
  email: string
  discordId: string | null
  organization: string | null
  phone: string | null
  hasUnresolvedMismatch: boolean
}

// The headcount of one event's people (GET person/summary): the overview's numbers in one call.
export interface EventPeopleSummaryDto {
  total: number
  byType: { typeId: string; count: number }[]
  byStage: { workflowId: string; stageId: string; count: number }[]
  // Event persons whose person has an identity mismatch nobody has resolved yet.
  unresolvedMismatches: number
}

export type UpdateEventPersonDto = {
  name?: string
  email?: string
  organization?: string | null
  phone?: string | null
  discordId?: string | null
}

export interface AssignEventPersonTeamDto {
  teamId: string | null
}

export type CreatePersonDto = Pick<
  PersonDto,
  'name' | 'email' | 'discordId' | 'organization'
>

// Where an identity mismatch was found while matching a person.
export type PersonMismatchSource = 'submission' | 'direct_add'

// One side of a mismatch. `eventPersonId` is the link in the mismatch's event (null when that person is
// not in the event); the correction goes through `PUT person/update/:eventPersonId`.
export interface PersonMismatchPersonDto {
  personId: string
  eventPersonId: string | null
  name: string
  email: string
  discordId: string | null
  organization: string | null
}

export interface PersonMismatchDto {
  id: string
  eventId: string | null
  source: PersonMismatchSource | null
  firstSeenAt: string
  lastSeenAt: string
  resolvedAt: string | null
  resolvedBy: string | null
  // true when HR decided the two are different people; the pair is never recorded again
  dismissed: boolean
  keptPerson: PersonMismatchPersonDto
  otherPerson: PersonMismatchPersonDto
}

export interface ResolvedPersonMismatchDto {
  id: string
  keptPersonId: string
  otherPersonId: string
  eventId: string | null
  resolvedAt: string
  resolvedBy: string
  dismissed: boolean
}
