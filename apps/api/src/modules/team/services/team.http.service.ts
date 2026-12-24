import { Injectable } from '@nestjs/common';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type {
    IResponsePaginationReturn,
    IResponseReturn,
} from '@common/response/interfaces/response.interface';
import { TeamDomain } from '@modules/team/domains/team.domain';
import type { TeamDto } from '@modules/team/dtos/team.dto';
import type { TeamCreateRequestDto } from '@modules/team/dtos/request/team.create.request.dto';
import type { TeamGetRequestDto } from '@modules/team/dtos/request/team.get.request.dto';
import type { TeamStaffListRequestDto } from '@modules/team/dtos/request/team.staff-list.request.dto';
import type { TeamUpdateRequestDto } from '@modules/team/dtos/request/team.update.request.dto';
import { TeamUtil } from '@modules/team/utils/team.util';

@Injectable()
export class TeamHttpService {
    constructor(
        private readonly teamDomain: TeamDomain,
        private readonly teamUtil: TeamUtil,
        private readonly paginationService: PaginationService,
    ) {}

    async getListOffsetByStaff(
        query: TeamStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<TeamDto>> {
        const params = this.paginationService.offset(query);
        const { data, ...others } = await this.teamDomain.getListOffsetByStaff(
            params,
            { eventId: query.eventId },
        );
        const teams = data.map(team => this.teamUtil.mapDto(team));

        return { data: teams, ...others };
    }

    async getOneById({
        id,
    }: TeamGetRequestDto): Promise<IResponseReturn<TeamDto>> {
        const team = await this.teamDomain.getOneById(id);
        const data = this.teamUtil.mapDto(team);

        return { data };
    }

    async create(dto: TeamCreateRequestDto): Promise<IResponseReturn<TeamDto>> {
        const team = await this.teamDomain.create(dto);
        const data = this.teamUtil.mapDto(team);

        return { data };
    }

    async update(
        { id }: TeamGetRequestDto,
        dto: TeamUpdateRequestDto,
    ): Promise<IResponseReturn<TeamDto>> {
        const team = await this.teamDomain.update(id, dto);
        const data = this.teamUtil.mapDto(team);

        return { data };
    }

    async archive({
        id,
    }: TeamGetRequestDto): Promise<IResponseReturn<TeamDto>> {
        const team = await this.teamDomain.archive(id);
        const data = this.teamUtil.mapDto(team);

        return { data };
    }

    async approve({
        id,
    }: TeamGetRequestDto): Promise<IResponseReturn<TeamDto>> {
        const team = await this.teamDomain.approve(id);
        const data = this.teamUtil.mapDto(team);

        return { data };
    }
}
