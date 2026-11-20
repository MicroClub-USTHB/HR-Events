import { Injectable } from '@nestjs/common';
import { McidResponseException } from '@common/mcid/exceptions/mcid.response.exception';
import { McidUnauthorizedException } from '@common/mcid/exceptions/mcid.unauthorized.exception';
import { McidDiscordService } from '@common/mcid/services/mcid.discord.service';
import {
    DiscordMcidMissingStatuses,
    DiscordNameMaxLength,
    DiscordScheduledEventDescriptionMaxLength,
    DiscordScheduledEventLocationMaxLength,
} from '@modules/discord/constants/discord.constant';
import { DiscordAlreadyProvisionedException } from '@modules/discord/exceptions/discord.already-provisioned.exception';
import { DiscordLayoutNotFoundException } from '@modules/discord/exceptions/discord.layout.not-found.exception';
import { DiscordMcidForbiddenException } from '@modules/discord/exceptions/discord.mcid-forbidden.exception';
import { DiscordMcidUnavailableException } from '@modules/discord/exceptions/discord.mcid-unavailable.exception';
import { DiscordNotLinkedException } from '@modules/discord/exceptions/discord.not-linked.exception';
import { DiscordScheduledEventInvalidDatesException } from '@modules/discord/exceptions/discord.scheduled-event.invalid-dates.exception';
import type {
    IDiscord,
    IDiscordPatch,
} from '@modules/discord/interfaces/discord.interface';
import type {
    IDiscordLayoutChannel,
    IDiscordLayoutDefinition,
} from '@modules/discord/interfaces/discord.layout-definition.interface';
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
            // MCID answers 403 for a server the project may not manage (or a missing scope).
            if (error instanceof McidUnauthorizedException) {
                throw new DiscordMcidForbiddenException();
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
        const exists = discord.resources.categories.some(
            item => item.name === name,
        );
        if (exists) {
            return discord;
        }
        const idempotencyKey = this.discordUtil.buildIdempotencyKey(
            discord,
            'category',
            name,
        );
        const created = await this.callMcid(() =>
            this.mcidDiscordService.createCategory(discord.guildId, {
                name,
                idempotencyKey,
            }),
        );

        return this.persist(discord.eventId, {
            categoryId: discord.categoryId ?? created.id,
            resources: {
                ...discord.resources,
                categories: [
                    ...discord.resources.categories,
                    { name, id: created.id, channels: [] },
                ],
            },
        });
    }

    private async ensureChannels(
        discord: IDiscord,
        categoryName: string,
        channels: IDiscordLayoutChannel[],
        eventName: string,
    ): Promise<IDiscord> {
        let current = discord;
        for (const channel of channels) {
            const name = this.discordUtil.resolveName(channel.name, eventName);
            const category = current.resources.categories.find(
                item => item.name === categoryName,
            );
            if (!category) {
                return current;
            }
            const exists = category.channels.some(item => item.name === name);
            if (exists) {
                continue;
            }
            const idempotencyKey = this.discordUtil.buildIdempotencyKey(
                current,
                'channel',
                `${categoryName}/${name}`,
            );
            const created = await this.callMcid(() =>
                this.mcidDiscordService.createChannel(current.guildId, {
                    name,
                    type: channel.type,
                    parentId: category.id,
                    idempotencyKey,
                }),
            );
            current = await this.persist(current.eventId, {
                resources: {
                    ...current.resources,
                    categories: current.resources.categories.map(item =>
                        item.name === categoryName
                            ? {
                                  ...item,
                                  channels: [
                                      ...item.channels,
                                      {
                                          name,
                                          id: created.id,
                                          type: channel.type,
                                      },
                                  ],
                              }
                            : item,
                    ),
                },
            });
        }

        return current;
    }

    private async ensureCategories(
        discord: IDiscord,
        definition: IDiscordLayoutDefinition,
        eventName: string,
    ): Promise<IDiscord> {
        let current = discord;
        for (const category of definition.categories) {
            const categoryName = this.discordUtil.resolveName(
                category.name,
                eventName,
            );
            const withCategory = await this.ensureCategory(
                current,
                categoryName,
            );
            current = await this.ensureChannels(
                withCategory,
                categoryName,
                category.channels,
                eventName,
            );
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

    private async ensureInvite(discord: IDiscord): Promise<IDiscord> {
        if (discord.inviteUrl) {
            return discord;
        }
        const channel = discord.resources.categories
            .flatMap(category => category.channels)
            .find(item => item.type === 'text');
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

        const withCategories = await this.ensureCategories(
            linked,
            definition,
            event.name,
        );
        const withRoles = await this.ensureRoles(
            withCategories,
            definition,
            event.name,
        );
        const withInvite = await this.ensureInvite(withRoles);

        return this.persist(withInvite.eventId, { provisionedAt: new Date() });
    }

    async createScheduledEvent(eventId: string): Promise<IDiscord> {
        const event = await this.eventDomain.getOneById(eventId);
        const linked = await this.findLinkOrThrow(eventId);
        if (linked.scheduledEventId) {
            return linked;
        }
        // Discord refuses a start in the past and an end not after the start.
        if (
            event.startsAt.getTime() <= Date.now() ||
            event.endsAt.getTime() <= event.startsAt.getTime()
        ) {
            throw new DiscordScheduledEventInvalidDatesException();
        }
        const idempotencyKey = this.discordUtil.buildIdempotencyKey(
            linked,
            'scheduled-event',
        );
        const created = await this.callMcid(() =>
            this.mcidDiscordService.createScheduledEvent(linked.guildId, {
                // Our event limits are longer than MCID's: cut to what it accepts.
                name: event.name.slice(0, DiscordNameMaxLength),
                description:
                    event.description.slice(
                        0,
                        DiscordScheduledEventDescriptionMaxLength,
                    ) || undefined,
                location: event.location.slice(
                    0,
                    DiscordScheduledEventLocationMaxLength,
                ),
                startsAt: event.startsAt.toISOString(),
                endsAt: event.endsAt.toISOString(),
                idempotencyKey,
            }),
        );

        return this.persist(eventId, { scheduledEventId: created.id });
    }
}
