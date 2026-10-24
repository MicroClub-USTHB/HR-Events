import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { TeamCreateRequestDto } from '@modules/team/dtos/request/team.create.request.dto';
import type { ITeam } from '@modules/team/interfaces/team.interface';

export interface ITeamRepository {
    findWithPaginationOffsetByStaff(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<ITeam>>;
    findOneById(id: string): Promise<ITeam | null>;
    create(dto: TeamCreateRequestDto): Promise<ITeam>;
}
