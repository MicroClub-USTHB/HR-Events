// Wire shape of a person type (spec "Data model"): camelCase, ISO-8601 strings.
export interface PersonTypeDto {
  id: string
  name: string
  isBuiltin: boolean
  archivedAt: string | null
}

export type CreatePersonTypeDto = Pick<PersonTypeDto, 'name'>

export type UpdatePersonTypeDto = Pick<PersonTypeDto, 'name'>

/**
 * `statusCode` in the error body of the person-type endpoints (51200 block).
 * Raised by the API's person exceptions and read by the web to word the refusal, so both use this one list.
 * @public
 */
export enum EnumPersonStatusCodeError {
  notFound = 51200,
  nameTaken = 51201,
  builtinLocked = 51202,
  archived = 51203,
}
