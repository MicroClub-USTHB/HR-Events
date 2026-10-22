import { Injectable } from '@nestjs/common';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { EventCreateRequestDto } from '@modules/event/dtos/request/event.create.request.dto';
import { EventInvalidDatesException } from '@modules/event/exceptions/event.invalid-dates.exception';
import { EventNotFoundException } from '@modules/event/exceptions/event.not-found.exception';
import type { IEvent } from '@modules/event/interfaces/event.interface';
import { EventRepository } from '@modules/event/repositories/event.repository';

@Injectable()
export class EventDomain {
    constructor(private readonly eventRepository: EventRepository) {}

    async getListOffsetByStaff(
        params: IPaginationOffsetParams,
        includeArchived: boolean,
    ): Promise<IResponsePaginationReturn<IEvent>> {
        return this.eventRepository.findWithPaginationOffsetByStaff(
            params,
            includeArchived,
        );
    }

    async getOneById(id: string): Promise<IEvent> {
        const event = await this.eventRepository.findOneById(id);
        if (!event) {
            throw new EventNotFoundException();
        }

        return event;
    }

    async create(dto: EventCreateRequestDto): Promise<IEvent> {
        if (dto.endsAt <= dto.startsAt) {
            throw new EventInvalidDatesException();
        }

        return this.eventRepository.create(dto);
    }
}
