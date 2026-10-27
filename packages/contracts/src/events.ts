// Wire shape of an Event (spec "Data model"): camelCase, ISO-8601 strings.
export interface EventDto {
  id: string
  name: string
  description: string
  location: string
  startsAt: string
  endsAt: string
  phaseId: string | null
  createdBy: string | null
  archivedAt: string | null
}

export interface CreateEventDto {
  name: string
  description: string
  location: string
  startsAt: string
  endsAt: string
  phaseId?: string
}

export type UpdateEventDto = Partial<CreateEventDto>

// Wire shape of an event phase from the club-wide list (S3).
export interface EventPhaseDto {
  id: string
  name: string
  position: number
}

export type CreateEventPhaseDto = Pick<EventPhaseDto, 'name'>

export type UpdateEventPhaseDto = Pick<EventPhaseDto, 'name'>

// Full ordered list of phase ids; positions 1..N are derived from the order.
export interface ReorderEventPhasesDto {
  phases: string[]
}
