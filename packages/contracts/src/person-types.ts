// Wire shape of a person type (spec "Data model"): camelCase, ISO-8601 strings.
export interface PersonTypeDto {
  id: string;
  name: string;
  isBuiltin: boolean;
  archivedAt: string | null;
}

export type CreatePersonTypeDto = Pick<PersonTypeDto, "name">;

export type UpdatePersonTypeDto = Pick<PersonTypeDto, "name">;

/**
 * `statusCode` in the error body of the person module (51200 block: person types,
 * persons and event persons).
 * Raised by the API's person exceptions and read by the web to word the refusal, so both use this one list.
 * @public
 */
export enum EnumPersonStatusCodeError {
  notFound = 51200,
  nameTaken = 51201,
  builtinLocked = 51202,
  archived = 51203,
  eventPersonNotFound = 51204,
  eventPersonAlreadyExists = 51205,
  eventPersonNotParticipant = 51206,
  eventPersonTeamEventMismatch = 51207,
  memberRequired = 51208,
  personNotFound = 51209,
  emailTaken = 51210,
  discordIdTaken = 51211,
  mismatchNotFound = 51212,
  mismatchAlreadyResolved = 51213,
}
