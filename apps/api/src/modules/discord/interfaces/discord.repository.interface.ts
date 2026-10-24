import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { DiscordCreateRequestDto } from '@modules/discord/dtos/request/discord.create.request.dto';
import type { IDiscord } from '@modules/discord/interfaces/discord.interface';

export interface IDiscordRepository {
    findWithPaginationOffsetByStaff(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<IDiscord>>;
    findOneById(id: string): Promise<IDiscord | null>;
    create(dto: DiscordCreateRequestDto): Promise<IDiscord>;
}
