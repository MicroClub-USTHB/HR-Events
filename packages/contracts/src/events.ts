// Wire shape of an Event (spec "Data model"): camelCase, ISO-8601 strings.
export type RegistrationStatus = 'draft' | 'open' | 'closed'

export interface EventDto {
  id: string
  name: string
  startsAt: string
  endsAt: string
  location: string
  description: string
  isTeamBased: boolean
  discordInviteUrl: string | null
  registrationStatus: RegistrationStatus
  archivedAt: string | null
}

export type CreateEventDto = Pick<
  EventDto,
  'name' | 'startsAt' | 'endsAt' | 'location' | 'description' | 'isTeamBased'
>
