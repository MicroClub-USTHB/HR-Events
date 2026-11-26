import { Injectable } from '@nestjs/common';
import { EventDomain } from '@modules/event/domains/event.domain';
import type { DiscordLinkRequestDto } from '@modules/discord/dtos/request/discord.link.request.dto';
import { DiscordAlreadyProvisionedException } from '@modules/discord/exceptions/discord.already-provisioned.exception';
import { DiscordNotFoundException } from '@modules/discord/exceptions/discord.not-found.exception';
import type { IDiscord } from '@modules/discord/interfaces/discord.interface';
import { DiscordRepository } from '@modules/discord/repositories/discord.repository';

@Injectable()
export class DiscordDomain {
    constructor(
        private readonly discordRepository: DiscordRepository,
        private readonly eventDomain: EventDomain,
    ) {}

    async getOneByEventId(eventId: string): Promise<IDiscord | null> {
        await this.eventDomain.getOneById(eventId);

        return this.discordRepository.findOneByEventId(eventId);
    }

    async link(eventId: string, dto: DiscordLinkRequestDto): Promise<IDiscord> {
        await this.eventDomain.getOneById(eventId);
        const current = await this.discordRepository.findOneByEventId(eventId);
        if (current?.provisionedAt && current.guildId !== dto.guildId) {
            throw new DiscordAlreadyProvisionedException();
        }

        return this.discordRepository.upsertByEventId(eventId, {
            guildId: dto.guildId,
            inviteUrl:
                dto.inviteUrl === undefined
                    ? (current?.inviteUrl ?? null)
                    : dto.inviteUrl,
        });
    }

    async unlink(eventId: string): Promise<IDiscord> {
        await this.eventDomain.getOneById(eventId);
        const deleted =
            await this.discordRepository.deleteOneByEventId(eventId);
        if (!deleted) {
            throw new DiscordNotFoundException();
        }

        return deleted;
    }
}
