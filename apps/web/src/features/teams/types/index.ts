// UI shape of a participant team (scope S6). The wire shape (TeamDto) lives in @hr-event/contracts.
export interface Team {
  id: string
  eventId: string
  name: string
  /** Free text about the team; empty when none was given. */
  description: string
  archived: boolean
  /** False for a team a registrant named on the form: the form lists it only once HR approves it. */
  approved: boolean
}

export interface CreateTeamInput {
  eventId: string
  name: string
  description: string
}

// An internal comment HR leaves on a team (scope S6). The wire shape (TeamCommentDto) lives in @hr-event/contracts.
export interface TeamComment {
  id: string
  teamId: string
  /** The name the author went by in the club when writing. */
  authorName: string
  authorDiscordId: string
  body: string
  createdAt: Date
}

// An edit sends only the fields that changed.
export type UpdateTeamInput = Partial<
  Pick<CreateTeamInput, 'name' | 'description'>
>

// A failed call put into words: `message` for an alert, `fields` for messages under form fields (by field name).
export interface TeamError {
  message: string
  fields: Partial<Record<string, string>>
}
