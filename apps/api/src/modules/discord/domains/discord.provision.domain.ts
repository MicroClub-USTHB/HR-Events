import { Injectable } from '@nestjs/common';
import { McidResponseException } from '@common/mcid/exceptions/mcid.response.exception';
import { McidDiscordService } from '@common/mcid/services/mcid.discord.service';
import { DiscordMcidMissingStatuses } from '@modules/discord/constants/discord.constant';
import { DiscordAlreadyProvisionedException } from '@modules/discord/exceptions/discord.already-provisioned.exception';
import { DiscordLayoutNotFoundException } from '@modules/discord/exceptions/discord.layout.not-found.exception';
import { DiscordMcidUnavailableException } from '@modules/discord/exceptions/discord.mcid-unavailable.exception';
import { DiscordNotLinkedException } from '@modules/discord/exceptions/discord.not-linked.exception';
import type {
    IDiscord,
    IDiscordPatch,
} from '@modules/discord/interfaces/discord.interface';
import type { IDiscordLayoutDefinition } from '@modules/discord/interfaces/discord.layout-definition.interface';
import { DiscordLayoutRepository } from '@modules/discord/repositories/discord.layout.repository';
import { DiscordRepository } from '@modules/discord/repositories/discord.repository';
import { DiscordUtil } from '@modules/discord/utils/discord.util';
import { EventDomain } from '@modules/event/domains/event.domain';

@Injectable()
export class DiscordProvisionDomain {
    constructor(
        private readonly discordRepository: DiscordRepository,
        private readonly discordLayoutRepository: DiscordLayoutRepository,
        private readonly eventDomain: EventDomain,
        private readonly mcidDiscordService: McidDiscordService,
        private readonly discordUtil: DiscordUtil,
    ) {}

    private async callMcid<T>(call: () => Promise<T>): Promise<T> {
        try {
            return await call();
        } catch (error) {
            const isMissing =
                error instanceof McidResponseException &&
                DiscordMcidMissingStatuses.includes(error.responseStatus);
            if (isMissing) {
                throw new DiscordMcidUnavailableException();
            }

            throw error;
        }
    }

    private async findLinkOrThrow(eventId: string): Promise<IDiscord> {
        const discord = await this.discordRepository.findOneByEventId(eventId);
        if (!discord) {
            throw new DiscordNotLinkedException();
        }

        return discord;
    }

    private async persist(
        eventId: string,
        patch: IDiscordPatch,
    ): Promise<IDiscord> {
        const discord = await this.discordRepository.updateByEventId(
            eventId,
            patch,
        );
        if (!discord) {
            throw new DiscordNotLinkedException();
        }

        return discord;
    }

    private async ensureCategory(
        discord: IDiscord,
        name: string,
    ): Promise<IDiscord> {
        if (discord.categoryId) {
            return discord;
        }
        const idempotencyKey = this.discordUtil.buildIdempotencyKey(
            discord,
            'category',
        );
        const created = await this.callMcid(() =>
            this.mcidDiscordService.createCategory(discord.guildId, {
                name,
                idempotencyKey,
            }),
        );

        return this.persist(discord.eventId, { categoryId: created.id });
    }

    private async ensureChannels(
        discord: IDiscord,
        definition: IDiscordLayoutDefinition,
        eventName: string,
    ): Promise<IDiscord> {
        let current = discord;
        for (const channel of definition.channels) {
            const name = this.discordUtil.resolveName(channel.name, eventName);
            const exists = current.resources.channels.some(
                item => item.name === name,
            );
            if (exists) {
                continue;
            }
            const idempotencyKey = this.discordUtil.buildIdempotencyKey(
                current,
                'channel',
                name,
            );
            const created = await this.callMcid(() =>
                this.mcidDiscordService.createChannel(current.guildId, {
                    name,
                    type: channel.type,
                    parentId: current.categoryId ?? undefined,
                    idempotencyKey,
                }),
            );
            current = await this.persist(current.eventId, {
                resources: {
                    ...current.resources,
                    channels: [
                        ...current.resources.channels,
                        { name, id: created.id },
                    ],
                },
            });
        }

        return current;
    }

    private async ensureRoles(
        discord: IDiscord,
        definition: IDiscordLayoutDefinition,
        eventName: string,
    ): Promise<IDiscord> {
        let current = discord;
        for (const role of definition.roles) {
            const name = this.discordUtil.resolveName(role.name, eventName);
            const exists = current.resources.roles.some(
                item => item.name === name,
            );
            if (exists) {
                continue;
            }
            const idempotencyKey = this.discordUtil.buildIdempotencyKey(
                current,
                'role',
                name,
            );
            const created = await this.callMcid(() =>
                this.mcidDiscordService.createRole(current.guildId, {
                    name,
                    color: role.color,
                    idempotencyKey,
                }),
            );
            current = await this.persist(current.eventId, {
                resources: {
                    ...current.resources,
                    roles: [
                        ...current.resources.roles,
                        { name, id: created.id },
                    ],
                },
            });
        }

        return current;
    }

    private async ensureInvite(
        discord: IDiscord,
        definition: IDiscordLayoutDefinition,
        eventName: string,
    ): Promise<IDiscord> {
        if (discord.inviteUrl) {
            return discord;
        }
        const firstText = definition.channels.find(
            channel => channel.type === 'text',
        );
        const firstTextName = firstText
            ? this.discordUtil.resolveName(firstText.name, eventName)
            : null;
        const channel = discord.resources.channels.find(
            item => item.name === firstTextName,
        );
        if (!channel) {
            return discord;
        }
        const idempotencyKey = this.discordUtil.buildIdempotencyKey(
            discord,
            'invite',
        );
        const invite = await this.callMcid(() =>
            this.mcidDiscordService.createInvite(discord.guildId, channel.id, {
                idempotencyKey,
            }),
        );

        return this.persist(discord.eventId, { inviteUrl: invite.url });
    }

    async provision(
        eventId: string,
        layoutTemplateId: string,
    ): Promise<IDiscord> {
        const event = await this.eventDomain.getOneById(eventId);
        const linked = await this.findLinkOrThrow(eventId);
        if (linked.provisionedAt) {
            throw new DiscordAlreadyProvisionedException();
        }
        const layout =
            await this.discordLayoutRepository.findOneById(layoutTemplateId);
        if (!layout) {
            throw new DiscordLayoutNotFoundException();
        }
        const { definition } = layout;
        const categoryName = this.discordUtil.resolveName(
            definition.categoryName,
            event.name,
        );

        const withCategory = await this.ensureCategory(linked, categoryName);
        const withChannels = await this.ensureChannels(
            withCategory,
            definition,
            event.name,
        );
        const withRoles = await this.ensureRoles(
            withChannels,
            definition,
            event.name,
        );
        const withInvite = await this.ensureInvite(
            withRoles,
            definition,
            event.name,
        );

        return this.persist(withInvite.eventId, { provisionedAt: new Date() });
    }

    async createScheduledEvent(eventId: string): Promise<IDiscord> {
        const event = await this.eventDomain.getOneById(eventId);
        const linked = await this.findLinkOrThrow(eventId);
        if (linked.scheduledEventId) {
            return linked;
        }
        const idempotencyKey = this.discordUtil.buildIdempotencyKey(
            linked,
            'scheduled-event',
        );
        const created = await this.callMcid(() =>
            this.mcidDiscordService.createScheduledEvent(linked.guildId, {
                name: event.name,
                description: event.description || undefined,
                location: event.location,
                startsAt: event.startsAt.toISOString(),
                endsAt: event.endsAt.toISOString(),
                idempotencyKey,
            }),
        );

        return this.persist(eventId, { scheduledEventId: created.id });
    }
}
