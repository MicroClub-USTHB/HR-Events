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
  sourceSubmissionId: string | null
  addedBy: string | null
  name: string
  email: string
  discordId: string | null
  organization: string | null
  phone: string | null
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
