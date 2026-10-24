import { Injectable } from '@nestjs/common';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type {
    IResponsePaginationReturn,
    IResponseReturn,
} from '@common/response/interfaces/response.interface';
import { EventDomain } from '@modules/event/domains/event.domain';
import type { EventDto } from '@modules/event/dtos/event.dto';
import type { EventCreateRequestDto } from '@modules/event/dtos/request/event.create.request.dto';
import type { EventGetRequestDto } from '@modules/event/dtos/request/event.get.request.dto';
import type { EventStaffListRequestDto } from '@modules/event/dtos/request/event.staff-list.request.dto';
import type { EventUpdateRequestDto } from '@modules/event/dtos/request/event.update.request.dto';
import { EventUtil } from '@modules/event/utils/event.util';

@Injectable()
export class EventHttpService {
    constructor(
        private readonly eventDomain: EventDomain,
        private readonly eventUtil: EventUtil,
        private readonly paginationService: PaginationService,
    ) {}

    async getListOffsetByStaff(
        query: EventStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<EventDto>> {
        const params = this.paginationService.offset(query);
        const { data, ...others } = await this.eventDomain.getListOffsetByStaff(
            params,
            {
                includeArchived: query.includeArchived,
                phaseId: query.phaseId,
                search: query.search,
            },
        );
        const events = data.map(event => this.eventUtil.mapDto(event));

        return { data: events, ...others };
    }

    async getOneById({
        id,
    }: EventGetRequestDto): Promise<IResponseReturn<EventDto>> {
        const event = await this.eventDomain.getOneById(id);
        const data = this.eventUtil.mapDto(event);

        return { data };
    }

    async create(
        dto: EventCreateRequestDto,
        createdBy: string | null,
    ): Promise<IResponseReturn<EventDto>> {
        const event = await this.eventDomain.create(dto, createdBy);
        const data = this.eventUtil.mapDto(event);

        return { data };
    }

    async update(
        { id }: EventGetRequestDto,
        dto: EventUpdateRequestDto,
    ): Promise<IResponseReturn<EventDto>> {
        const event = await this.eventDomain.update(id, dto);
        const data = this.eventUtil.mapDto(event);

        return { data };
    }

    async archive({
        id,
    }: EventGetRequestDto): Promise<IResponseReturn<EventDto>> {
        const event = await this.eventDomain.archive(id);
        const data = this.eventUtil.mapDto(event);

        return { data };
    }
}
