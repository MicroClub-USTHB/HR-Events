import { Injectable } from '@nestjs/common';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { EventPhaseDomain } from '@modules/event/domains/event.phase.domain';
import type { EventPhaseDto } from '@modules/event/dtos/event.phase.dto';
import type { EventPhaseCreateRequestDto } from '@modules/event/dtos/request/event.phase.create.request.dto';
import type { EventPhaseGetRequestDto } from '@modules/event/dtos/request/event.phase.get.request.dto';
import type { EventPhaseReorderRequestDto } from '@modules/event/dtos/request/event.phase.reorder.request.dto';
import { EventPhaseUtil } from '@modules/event/utils/event.phase.util';

@Injectable()
export class EventPhaseHttpService {
    constructor(
        private readonly eventPhaseDomain: EventPhaseDomain,
        private readonly eventPhaseUtil: EventPhaseUtil,
    ) {}

    async getListByStaff(): Promise<IResponseReturn<EventPhaseDto[]>> {
        const phases = await this.eventPhaseDomain.getListOrderedByStaff();
        const data = phases.map(phase => this.eventPhaseUtil.mapDto(phase));

        return { data };
    }

    async create(
        dto: EventPhaseCreateRequestDto,
    ): Promise<IResponseReturn<EventPhaseDto>> {
        const phase = await this.eventPhaseDomain.create(dto);
        const data = this.eventPhaseUtil.mapDto(phase);

        return { data };
    }

    async update(
        { id }: EventPhaseGetRequestDto,
        dto: EventPhaseCreateRequestDto,
    ): Promise<IResponseReturn<EventPhaseDto>> {
        const phase = await this.eventPhaseDomain.rename(id, dto);
        const data = this.eventPhaseUtil.mapDto(phase);

        return { data };
    }

    async reorder(
        dto: EventPhaseReorderRequestDto,
    ): Promise<IResponseReturn<EventPhaseDto[]>> {
        const phases = await this.eventPhaseDomain.reorder(dto);
        const data = phases.map(phase => this.eventPhaseUtil.mapDto(phase));

        return { data };
    }

    async delete({
        id,
    }: EventPhaseGetRequestDto): Promise<IResponseReturn<EventPhaseDto>> {
        const phase = await this.eventPhaseDomain.deleteOneById(id);
        const data = this.eventPhaseUtil.mapDto(phase);

        return { data };
    }
}
