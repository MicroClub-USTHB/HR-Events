import { Injectable } from '@nestjs/common';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { TeamCreateRequestDto } from '@modules/team/dtos/request/team.create.request.dto';
import { TeamNotFoundException } from '@modules/team/exceptions/team.not-found.exception';
import type { ITeam } from '@modules/team/interfaces/team.interface';
import { TeamRepository } from '@modules/team/repositories/team.repository';

@Injectable()
export class TeamDomain {
    constructor(private readonly teamRepository: TeamRepository) {}

    async getListOffsetByStaff(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<ITeam>> {
        return this.teamRepository.findWithPaginationOffsetByStaff(params);
    }

    async getOneById(id: string): Promise<ITeam> {
        const team = await this.teamRepository.findOneById(id);
        if (!team) {
            throw new TeamNotFoundException();
        }

        return team;
    }

    async create(dto: TeamCreateRequestDto): Promise<ITeam> {
        return this.teamRepository.create(dto);
    }
}
