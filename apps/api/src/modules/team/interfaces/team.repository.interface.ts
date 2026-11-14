import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type {
    ITeam,
    ITeamInsertData,
    ITeamUpdateData,
} from '@modules/team/interfaces/team.interface';

export interface ITeamListOptions {
    eventId: string;
}

export interface ITeamRepository {
    findWithPaginationOffsetByStaff(
        params: IPaginationOffsetParams,
        options: ITeamListOptions,
    ): Promise<IResponsePaginationReturn<ITeam>>;
    findOneById(id: string): Promise<ITeam | null>;
    create(data: ITeamInsertData): Promise<ITeam>;
    updateById(id: string, data: ITeamUpdateData): Promise<ITeam | null>;
    archiveById(id: string): Promise<ITeam | null>;
    findByIds(ids: string[]): Promise<ITeam[]>;
}
