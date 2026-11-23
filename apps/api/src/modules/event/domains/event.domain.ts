import { Injectable, Logger } from '@nestjs/common';
import { DatabaseUtil } from '@common/database/utils/database.util';
import { AppUnknownException } from '@app/exceptions/app.unknown.exception';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { EventCreateRequestDto } from '@modules/event/dtos/request/event.create.request.dto';
import type { EventUpdateRequestDto } from '@modules/event/dtos/request/event.update.request.dto';
import { EventArchivedException } from '@modules/event/exceptions/event.archived.exception';
import { EventInvalidDatesException } from '@modules/event/exceptions/event.invalid-dates.exception';
import { EventNotFoundException } from '@modules/event/exceptions/event.not-found.exception';
import { EventPhaseNotFoundException } from '@modules/event/exceptions/event.phase.not-found.exception';
import type {
    IEvent,
    IEventUpdateData,
} from '@modules/event/interfaces/event.interface';
import type { IEventListOptions } from '@modules/event/interfaces/event.repository.interface';
import { EventMultiaiOutboxRepository } from '@modules/event/repositories/event.multiai-outbox.repository';
import { EventPhaseRepository } from '@modules/event/repositories/event.phase.repository';
import { EventRepository } from '@modules/event/repositories/event.repository';

@Injectable()
export class EventDomain {
    private readonly logger = new Logger(EventDomain.name);

    constructor(
        private readonly eventRepository: EventRepository,
        private readonly eventPhaseRepository: EventPhaseRepository,
        private readonly databaseUtil: DatabaseUtil,
        private readonly eventMultiaiOutboxRepository: EventMultiaiOutboxRepository,
    ) {}

    /**
     * Queues the event for the MultiAi sync. A queue failure never fails the
     * create: the backfill script re-queues any event that has no row.
     */
    private async queueForMultiai(eventId: string): Promise<void> {
        try {
            await this.eventMultiaiOutboxRepository.enqueue(eventId);
        } catch (error) {
            this.logger.error(
                `Could not queue event ${eventId} for the MultiAi sync`,
                error,
            );
        }
    }

    async getListOffsetByStaff(
        params: IPaginationOffsetParams,
        options: IEventListOptions,
    ): Promise<IResponsePaginationReturn<IEvent>> {
        return this.eventRepository.findWithPaginationOffsetByStaff(
            params,
            options,
        );
    }

    async getOneById(id: string): Promise<IEvent> {
        const event = await this.eventRepository.findOneById(id);
        if (!event) {
            throw new EventNotFoundException();
        }

        return event;
    }

    async create(
        dto: EventCreateRequestDto,
        createdBy: string | null,
    ): Promise<IEvent> {
        if (dto.endsAt < dto.startsAt) {
            throw new EventInvalidDatesException();
        }
        if (dto.phaseId !== undefined) {
            const phase = await this.eventPhaseRepository.findOneById(
                dto.phaseId,
            );
            if (!phase) {
                throw new EventPhaseNotFoundException();
            }
        }

        let created: IEvent;
        try {
            created = await this.eventRepository.create(dto, createdBy);
        } catch (error) {
            if (this.databaseUtil.isForeignKeyViolation(error)) {
                throw new EventPhaseNotFoundException();
            }
            throw new AppUnknownException(error);
        }

        await this.queueForMultiai(created.id);

        return created;
    }

    async update(id: string, dto: EventUpdateRequestDto): Promise<IEvent> {
        const current = await this.eventRepository.findOneById(id);
        if (!current) {
            throw new EventNotFoundException();
        }
        if (current.archivedAt) {
            throw new EventArchivedException();
        }
        const startsAt = dto.startsAt ?? current.startsAt;
        const endsAt = dto.endsAt ?? current.endsAt;
        if (endsAt < startsAt) {
            throw new EventInvalidDatesException();
        }
        if (dto.phaseId !== undefined) {
            const phase = await this.eventPhaseRepository.findOneById(
                dto.phaseId,
            );
            if (!phase) {
                throw new EventPhaseNotFoundException();
            }
        }
        const data: IEventUpdateData = {
            name: dto.name,
            description: dto.description,
            location: dto.location,
            startsAt: dto.startsAt,
            endsAt: dto.endsAt,
            phaseId: dto.phaseId,
        };
        const event = await this.eventRepository.updateById(id, data);
        if (!event) {
            throw new EventArchivedException();
        }

        return event;
    }

    async archive(id: string): Promise<IEvent> {
        const current = await this.eventRepository.findOneById(id);
        if (!current) {
            throw new EventNotFoundException();
        }
        if (current.archivedAt) {
            throw new EventArchivedException();
        }
        const event = await this.eventRepository.archiveById(id);
        if (!event) {
            throw new EventArchivedException();
        }

        return event;
    }
}
