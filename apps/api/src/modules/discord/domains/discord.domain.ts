import { Injectable } from '@nestjs/common';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { DiscordCreateRequestDto } from '@modules/discord/dtos/request/discord.create.request.dto';
import { DiscordNotFoundException } from '@modules/discord/exceptions/discord.not-found.exception';
import type { IDiscord } from '@modules/discord/interfaces/discord.interface';
import { DiscordRepository } from '@modules/discord/repositories/discord.repository';

@Injectable()
export class DiscordDomain {
    constructor(private readonly discordRepository: DiscordRepository) {}

    async getListOffsetByStaff(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<IDiscord>> {
        return this.discordRepository.findWithPaginationOffsetByStaff(params);
    }

    async getOneById(id: string): Promise<IDiscord> {
        const discord = await this.discordRepository.findOneById(id);
        if (!discord) {
            throw new DiscordNotFoundException();
        }

        return discord;
    }

    async create(dto: DiscordCreateRequestDto): Promise<IDiscord> {
        return this.discordRepository.create(dto);
    }
}
