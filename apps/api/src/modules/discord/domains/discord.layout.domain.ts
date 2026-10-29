import { Injectable } from '@nestjs/common';
import { AppUnknownException } from '@app/exceptions/app.unknown.exception';
import { DatabaseUtil } from '@common/database/utils/database.util';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { DiscordLayoutCreateRequestDto } from '@modules/discord/dtos/request/discord.layout.create.request.dto';
import { DiscordLayoutNameTakenException } from '@modules/discord/exceptions/discord.layout.name-taken.exception';
import { DiscordLayoutNotFoundException } from '@modules/discord/exceptions/discord.layout.not-found.exception';
import type { IDiscordLayout } from '@modules/discord/interfaces/discord.layout.interface';
import { DiscordLayoutRepository } from '@modules/discord/repositories/discord.layout.repository';

@Injectable()
export class DiscordLayoutDomain {
    constructor(
        private readonly discordLayoutRepository: DiscordLayoutRepository,
        private readonly databaseUtil: DatabaseUtil,
    ) {}

    private mapWriteError(error: unknown): Error {
        if (this.databaseUtil.isUniqueViolation(error)) {
            return new DiscordLayoutNameTakenException();
        }

        return new AppUnknownException(error);
    }

    async getListOffsetByStaff(
        params: IPaginationOffsetParams,
    ): Promise<IResponsePaginationReturn<IDiscordLayout>> {
        return this.discordLayoutRepository.findWithPaginationOffsetByStaff(
            params,
        );
    }

    async getOneById(id: string): Promise<IDiscordLayout> {
        const layout = await this.discordLayoutRepository.findOneById(id);
        if (!layout) {
            throw new DiscordLayoutNotFoundException();
        }

        return layout;
    }

    async create(
        dto: DiscordLayoutCreateRequestDto,
        updatedBy: string,
    ): Promise<IDiscordLayout> {
        try {
            return await this.discordLayoutRepository.create({
                ...dto,
                updatedBy,
            });
        } catch (error) {
            throw this.mapWriteError(error);
        }
    }

    async update(
        id: string,
        dto: DiscordLayoutCreateRequestDto,
        updatedBy: string,
    ): Promise<IDiscordLayout> {
        let layout: IDiscordLayout | null = null;
        try {
            layout = await this.discordLayoutRepository.updateById(id, {
                ...dto,
                updatedBy,
            });
        } catch (error) {
            throw this.mapWriteError(error);
        }
        if (!layout) {
            throw new DiscordLayoutNotFoundException();
        }

        return layout;
    }

    async deleteOneById(id: string): Promise<IDiscordLayout> {
        const layout = await this.discordLayoutRepository.deleteOneById(id);
        if (!layout) {
            throw new DiscordLayoutNotFoundException();
        }

        return layout;
    }
}
