// Wire shape of an Event (spec "Data model"): camelCase, ISO-8601 strings.
export interface EventDto {
  id: string;
  name: string;
  description: string;
  location: string;
  startsAt: string;
  endsAt: string;
  phaseId: string | null;
  createdBy: string | null;
  archivedAt: string | null;
}

export interface CreateEventDto {
  name: string;
  description: string;
  location: string;
  startsAt: string;
  endsAt: string;
  phaseId?: string;
}

export type UpdateEventDto = Partial<CreateEventDto>;

// Wire shape of an event phase from the club-wide list (S3).
export interface EventPhaseDto {
  id: string;
  name: string;
  position: number;
}

export type CreateEventPhaseDto = Pick<EventPhaseDto, "name">;

export type UpdateEventPhaseDto = Pick<EventPhaseDto, "name">;

// Full ordered list of phase ids; positions 1..N are derived from the order.
export interface ReorderEventPhasesDto {
  phases: string[];
}

/**
 * `statusCode` in the error body of the event and event-phase endpoints (51000 block).
 * Raised by the API's event exceptions and read by the web to word the refusal, so both use this one list.
 * @public
 */
export enum EnumEventStatusCodeError {
  notFound = 51000,
  invalidDates = 51001,
  archived = 51002,
  phaseNotFound = 51003,
  phaseNameTaken = 51004,
  phaseInUse = 51005,
  phaseReorderInvalid = 51006,
  phaseListFull = 51007,
}
