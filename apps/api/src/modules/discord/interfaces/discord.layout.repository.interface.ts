import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type {
    IDiscordLayout,
    IDiscordLayoutWriteData,
} from '@modules/discord/interfaces/discord.layout.interface';

export interface IDiscordLayoutRepository {
    findWithPaginationOffsetByStaff(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<IDiscordLayout>>;
    findOneById(id: string): Promise<IDiscordLayout | null>;
    create(data: IDiscordLayoutWriteData): Promise<IDiscordLayout>;
    updateById(
        id: string,
        data: IDiscordLayoutWriteData,
    ): Promise<IDiscordLayout | null>;
    deleteOneById(id: string): Promise<IDiscordLayout | null>;
}
