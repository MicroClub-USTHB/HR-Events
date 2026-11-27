// Wire shape of an Event (spec "Data model"): camelCase, ISO-8601 strings.
export interface EventDto {
  id: string
  name: string
  description: string
  location: string
  startsAt: string
  endsAt: string
  createdBy: string | null
  archivedAt: string | null
}

export interface CreateEventDto {
  name: string
  description: string
  location: string
  startsAt: string
  endsAt: string
}

export type UpdateEventDto = Partial<CreateEventDto>

/**
 * `statusCode` in the error body of the event endpoints (51000 block).
 * Raised by the API's event exceptions and read by the web to word the refusal, so both use this one list.
 * @public
 */
export enum EnumEventStatusCodeError {
  notFound = 51000,
  invalidDates = 51001,
  archived = 51002,
}
