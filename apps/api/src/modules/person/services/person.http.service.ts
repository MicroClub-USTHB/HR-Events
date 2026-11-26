import { Injectable } from '@nestjs/common';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type {
    IResponsePaginationReturn,
    IResponseReturn,
} from '@common/response/interfaces/response.interface';
import { PersonDomain } from '@modules/person/domains/person.domain';
import type { EventPersonDto } from '@modules/person/dtos/person.event-person.dto';
import type { EventPersonAssignTeamRequestDto } from '@modules/person/dtos/request/person.event-person.assign-team.request.dto';
import type { EventPersonGetRequestDto } from '@modules/person/dtos/request/person.event-person.get.request.dto';
import type { EventPersonListRequestDto } from '@modules/person/dtos/request/person.event-person.list.request.dto';
import type { EventPersonUpdateRequestDto } from '@modules/person/dtos/request/person.event-person.update.request.dto';
import type { IEventPersonListOptions } from '@modules/person/interfaces/person.event-person.interface';
import { PersonUtil } from '@modules/person/utils/person.util';
import type { EventPeopleSummaryDto } from '@modules/person/dtos/person.event-people-summary.dto';
import type { EventPeopleSummaryRequestDto } from '@modules/person/dtos/request/person.event-person.summary.request.dto';

@Injectable()
export class PersonHttpService {
    constructor(
        private readonly personDomain: PersonDomain,
        private readonly personUtil: PersonUtil,
        private readonly paginationService: PaginationService,
    ) {}

    async getListOffsetByStaff(
        query: EventPersonListRequestDto,
    ): Promise<IResponsePaginationReturn<EventPersonDto>> {
        const params = this.paginationService.offset(query);
        const options: IEventPersonListOptions = {
            eventId: query.eventId,
            workflowId: query.workflowId,
            stageId: query.stageId,
            teamId: query.teamId,
            personTypeId: query.personTypeId,
            search: query.search,
        };
        const { data, ...others } =
            await this.personDomain.getListOffsetByStaff(params, options);
        const items = data.map(eventPerson =>
            this.personUtil.mapEventPerson(eventPerson),
        );

        return { data: items, ...others };
    }

    async getSummary({
        eventId,
    }: EventPeopleSummaryRequestDto): Promise<
        IResponseReturn<EventPeopleSummaryDto>
    > {
        const data = await this.personDomain.getSummaryByEventId(eventId);

        return { data };
    }

    async getOneById({
        eventPersonId,
    }: EventPersonGetRequestDto): Promise<IResponseReturn<EventPersonDto>> {
        const detail = await this.personDomain.getOneDetailById(eventPersonId);
        const data = this.personUtil.mapEventPerson(detail);

        return { data };
    }

    async updatePerson(
        { eventPersonId }: EventPersonGetRequestDto,
        dto: EventPersonUpdateRequestDto,
    ): Promise<IResponseReturn<EventPersonDto>> {
        const detail = await this.personDomain.updatePerson(eventPersonId, dto);
        const data = this.personUtil.mapEventPerson(detail);

        return { data };
    }

    async assignTeam(
        { eventPersonId }: EventPersonGetRequestDto,
        dto: EventPersonAssignTeamRequestDto,
    ): Promise<IResponseReturn<EventPersonDto>> {
        const detail = await this.personDomain.assignTeam(eventPersonId, dto);
        const data = this.personUtil.mapEventPerson(detail);

        return { data };
    }
}
