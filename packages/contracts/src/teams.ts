// Wire shape of a Team (spec "Data model"): camelCase, ISO-8601 strings.
export interface TeamDto {
  id: string
  eventId: string
  name: string
  description: string
  archivedAt: string | null
  /** Null while the team waits for HR approval: the registration form does not list it yet. */
  approvedAt: string | null
}

export type CreateTeamDto = Pick<TeamDto, 'eventId' | 'name' | 'description'>

// Every field optional: an edit sends only what changed. A team never moves to another event.
export type UpdateTeamDto = Partial<Pick<TeamDto, 'name' | 'description'>>

/**
 * `statusCode` in the error body of the team endpoints (51100 block).
 * Raised by the API's team exceptions and read by the web to word the refusal, so both use this one list.
 * @public
 */
export enum EnumTeamStatusCodeError {
  notFound = 51100,
  nameTaken = 51101,
  archived = 51102,
  commentNotFound = 51103,
}

// Wire shape of an internal comment HR leaves on a team: ISO-8601 strings.
export interface TeamCommentDto {
  id: string
  teamId: string
  authorDiscordId: string
  /** The name the author had when writing. */
  authorName: string
  body: string
  createdAt: string
}

export interface CreateTeamCommentDto {
  body: string
}
