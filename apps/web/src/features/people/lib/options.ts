import type { PeopleOption } from '../types'

// The built-in type that may be in a team (scope S6). Built-in names are locked, so the name identifies it.
export const PARTICIPANT_TYPE_NAME = 'participant'

/** The name of a team or a person type, read from its list; the list is undefined while it loads or failed. */
export function optionName(
  id: string,
  options: PeopleOption[] | undefined,
  failed: boolean,
  unknown: string,
): string {
  if (options === undefined) {
    return failed ? 'Not available' : 'Loading…'
  }
  return options.find((option) => option.id === id)?.name ?? unknown
}

/** Whether the event person's type is `participant`; unknown while the type list is not there. */
export function isParticipantType(
  typeId: string,
  personTypes: PeopleOption[] | undefined,
): boolean | undefined {
  if (personTypes === undefined) {
    return undefined
  }
  return (
    personTypes.find((type) => type.id === typeId)?.name ===
    PARTICIPANT_TYPE_NAME
  )
}
