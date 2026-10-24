import { Injectable } from '@nestjs/common';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type {
    IResponsePaginationReturn,
    IResponseReturn,
} from '@common/response/interfaces/response.interface';
import { DiscordDomain } from '@modules/discord/domains/discord.domain';
import type { DiscordDto } from '@modules/discord/dtos/discord.dto';
import type { DiscordCreateRequestDto } from '@modules/discord/dtos/request/discord.create.request.dto';
import type { DiscordGetRequestDto } from '@modules/discord/dtos/request/discord.get.request.dto';
import type { DiscordStaffListRequestDto } from '@modules/discord/dtos/request/discord.staff-list.request.dto';
import { DiscordUtil } from '@modules/discord/utils/discord.util';

@Injectable()
export class DiscordHttpService {
    constructor(
        private readonly discordDomain: DiscordDomain,
        private readonly discordUtil: DiscordUtil,
        private readonly paginationService: PaginationService,
    ) {}

    async getListOffsetByStaff(
        query: DiscordStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<DiscordDto>> {
        const params = this.paginationService.offset(query);
        const { data, ...others } =
            await this.discordDomain.getListOffsetByStaff(params);
        const items = data.map(discord => this.discordUtil.mapDto(discord));

        return { data: items, ...others };
    }

    async getOneById({
        id,
    }: DiscordGetRequestDto): Promise<IResponseReturn<DiscordDto>> {
        const discord = await this.discordDomain.getOneById(id);
        const data = this.discordUtil.mapDto(discord);

        return { data };
    }

    async create(
        dto: DiscordCreateRequestDto,
    ): Promise<IResponseReturn<DiscordDto>> {
        const discord = await this.discordDomain.create(dto);
        const data = this.discordUtil.mapDto(discord);

        return { data };
    }
}
