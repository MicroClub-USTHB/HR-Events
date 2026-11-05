// Wire shape of a Team (spec "Data model"): camelCase, ISO-8601 strings.
export interface TeamDto {
  id: string
  eventId: string
  name: string
  description: string
  archivedAt: string | null
}

export type CreateTeamDto = Pick<
  TeamDto,
  'eventId' | 'name' | 'description'
>
