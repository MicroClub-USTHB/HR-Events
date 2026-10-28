// Wire shape of a Team (spec "Data model"): camelCase, ISO-8601 strings.
export type TeamKind = 'staff' | 'participant'

export interface TeamDto {
  id: string
  eventId: string
  name: string
  description: string
  kind: TeamKind
  archivedAt: string | null
}

export type CreateTeamDto = Pick<
  TeamDto,
  'eventId' | 'name' | 'description' | 'kind'
>
