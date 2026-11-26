import { Injectable } from '@nestjs/common';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { DiscordProvisionDomain } from '@modules/discord/domains/discord.provision.domain';
import type { DiscordProvisionRequestDto } from '@modules/discord/dtos/request/discord.provision.request.dto';
import { DiscordDomain } from '@modules/discord/domains/discord.domain';
import type { DiscordDto } from '@modules/discord/dtos/discord.dto';
import type { DiscordGetRequestDto } from '@modules/discord/dtos/request/discord.get.request.dto';
import type { DiscordLinkRequestDto } from '@modules/discord/dtos/request/discord.link.request.dto';
import { DiscordUtil } from '@modules/discord/utils/discord.util';

@Injectable()
export class DiscordHttpService {
    constructor(
        private readonly discordDomain: DiscordDomain,
        private readonly discordProvisionDomain: DiscordProvisionDomain,
        private readonly discordUtil: DiscordUtil,
    ) {}

    async getOneByEventId({
        eventId,
    }: DiscordGetRequestDto): Promise<IResponseReturn<DiscordDto | null>> {
        const discord = await this.discordDomain.getOneByEventId(eventId);
        const data = discord ? this.discordUtil.mapDto(discord) : null;

        return { data };
    }

    async link(
        { eventId }: DiscordGetRequestDto,
        dto: DiscordLinkRequestDto,
    ): Promise<IResponseReturn<DiscordDto>> {
        const discord = await this.discordDomain.link(eventId, dto);
        const data = this.discordUtil.mapDto(discord);

        return { data };
    }

    async unlink({
        eventId,
    }: DiscordGetRequestDto): Promise<IResponseReturn<DiscordDto>> {
        const discord = await this.discordDomain.unlink(eventId);
        const data = this.discordUtil.mapDto(discord);

        return { data };
    }

    async provision(
        { eventId }: DiscordGetRequestDto,
        { layoutTemplateId }: DiscordProvisionRequestDto,
    ): Promise<IResponseReturn<DiscordDto>> {
        const discord = await this.discordProvisionDomain.provision(
            eventId,
            layoutTemplateId,
        );
        const data = this.discordUtil.mapDto(discord);

        return { data };
    }

    async createScheduledEvent({
        eventId,
    }: DiscordGetRequestDto): Promise<IResponseReturn<DiscordDto>> {
        const discord =
            await this.discordProvisionDomain.createScheduledEvent(eventId);
        const data = this.discordUtil.mapDto(discord);

        return { data };
    }
}
