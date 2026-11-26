import { Injectable } from '@nestjs/common';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type {
    IResponsePaginationReturn,
    IResponseReturn,
} from '@common/response/interfaces/response.interface';
import { DiscordLayoutDomain } from '@modules/discord/domains/discord.layout.domain';
import type { DiscordLayoutDto } from '@modules/discord/dtos/discord.layout.dto';
import type { DiscordLayoutCreateRequestDto } from '@modules/discord/dtos/request/discord.layout.create.request.dto';
import type { DiscordLayoutGetRequestDto } from '@modules/discord/dtos/request/discord.layout.get.request.dto';
import type { DiscordLayoutStaffListRequestDto } from '@modules/discord/dtos/request/discord.layout.staff-list.request.dto';
import { DiscordLayoutUtil } from '@modules/discord/utils/discord.layout.util';

@Injectable()
export class DiscordLayoutHttpService {
    constructor(
        private readonly discordLayoutDomain: DiscordLayoutDomain,
        private readonly discordLayoutUtil: DiscordLayoutUtil,
        private readonly paginationService: PaginationService,
    ) {}

    async getListOffsetByStaff(
        query: DiscordLayoutStaffListRequestDto,
    ): Promise<IResponsePaginationReturn<DiscordLayoutDto>> {
        const params = this.paginationService.offset(query);
        const { data, ...others } =
            await this.discordLayoutDomain.getListOffsetByStaff(params);
        const layouts = data.map(layout =>
            this.discordLayoutUtil.mapDto(layout),
        );

        return { data: layouts, ...others };
    }

    async getOneById({
        id,
    }: DiscordLayoutGetRequestDto): Promise<IResponseReturn<DiscordLayoutDto>> {
        const layout = await this.discordLayoutDomain.getOneById(id);
        const data = this.discordLayoutUtil.mapDto(layout);

        return { data };
    }

    async create(
        dto: DiscordLayoutCreateRequestDto,
        updatedBy: string,
    ): Promise<IResponseReturn<DiscordLayoutDto>> {
        const layout = await this.discordLayoutDomain.create(dto, updatedBy);
        const data = this.discordLayoutUtil.mapDto(layout);

        return { data };
    }

    async update(
        { id }: DiscordLayoutGetRequestDto,
        dto: DiscordLayoutCreateRequestDto,
        updatedBy: string,
    ): Promise<IResponseReturn<DiscordLayoutDto>> {
        const layout = await this.discordLayoutDomain.update(
            id,
            dto,
            updatedBy,
        );
        const data = this.discordLayoutUtil.mapDto(layout);

        return { data };
    }

    async delete({
        id,
    }: DiscordLayoutGetRequestDto): Promise<IResponseReturn<DiscordLayoutDto>> {
        const layout = await this.discordLayoutDomain.deleteOneById(id);
        const data = this.discordLayoutUtil.mapDto(layout);

        return { data };
    }
}
