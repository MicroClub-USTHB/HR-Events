import type { CreateEventDto, EventDto } from '@hr-event/contracts'
import type { CreateEventInput, HrEvent } from '../types'

export function toHrEvent(dto: EventDto): HrEvent {
  return {
    ...dto,
    startsAt: new Date(dto.startsAt),
    endsAt: new Date(dto.endsAt),
    archived: dto.archivedAt !== null,
  }
}

export function toCreateEventDto(input: CreateEventInput): CreateEventDto {
  return {
    ...input,
    startsAt: input.startsAt.toISOString(),
    endsAt: input.endsAt.toISOString(),
  }
}
