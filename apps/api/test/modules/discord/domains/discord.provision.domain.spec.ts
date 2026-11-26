import type { ConfigService } from '@nestjs/config';
import { McidHttpService } from '@common/mcid/services/mcid.http.service';
import { McidDiscordService as RealMcidDiscordService } from '@common/mcid/services/mcid.discord.service';
import { FakeMcidServer } from '@common/mcid/utils/mcid.fake-server.util';
import { McidResponseException } from '@common/mcid/exceptions/mcid.response.exception';
import { McidUnauthorizedException } from '@common/mcid/exceptions/mcid.unauthorized.exception';
import { McidUnavailableException } from '@common/mcid/exceptions/mcid.unavailable.exception';
import type { McidDiscordService } from '@common/mcid/services/mcid.discord.service';
import { DiscordProvisionDomain } from '@modules/discord/domains/discord.provision.domain';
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
import type { IDiscordLayout } from '@modules/discord/interfaces/discord.layout.interface';
import type { DiscordLayoutRepository } from '@modules/discord/repositories/discord.layout.repository';
import type { DiscordRepository } from '@modules/discord/repositories/discord.repository';
import { DiscordUtil } from '@modules/discord/utils/discord.util';
import type { EventDomain } from '@modules/event/domains/event.domain';
import { EventNotFoundException } from '@modules/event/exceptions/event.not-found.exception';
import type { IEvent } from '@modules/event/interfaces/event.interface';

const eventId = 'c0d7c0d7-4a01-4f6a-81a5-5df3d31f2347';
const layoutId = '2c71c0d7-4a01-4f6a-81a5-5df3d31f2347';

const event = {
    id: eventId,
    name: 'Hackathon',
    description: 'A weekend of building',
    location: 'USTHB',
    startsAt: new Date('2026-12-05T09:00:00Z'),
    endsAt: new Date('2026-12-06T09:00:00Z'),
} as IEvent;

const linked: IDiscord = {
    id: '93af3f5f-4a01-4f6a-81a5-5df3d31f2347',
    eventId,
    guildId: '900000000000000001',
    inviteUrl: null,
    categoryId: null,
    scheduledEventId: null,
    resources: { categories: [], roles: [] },
    provisionedAt: null,
    createdAt: new Date('2026-10-01T00:00:00Z'),
    updatedAt: new Date('2026-10-01T00:00:00Z'),
};

const layout: IDiscordLayout = {
    id: layoutId,
    name: 'Hackathon',
    definition: {
        categories: [
            {
                name: '{event}',
                channels: [
                    { name: 'welcome', type: 'text' },
                    { name: 'help', type: 'text' },
                    { name: 'lounge', type: 'voice' },
                ],
            },
            {
                name: '{event} staff',
                channels: [
                    { name: 'planning', type: 'text' },
                    { name: 'help', type: 'text' },
                ],
            },
        ],
        roles: [
            { name: '{event} staff', color: 0xff0000 },
            { name: '{event} mentor' },
        ],
    },
    updatedBy: '123456789012345678',
    createdAt: new Date('2026-10-01T00:00:00Z'),
    updatedAt: new Date('2026-10-01T00:00:00Z'),
};

describe('DiscordProvisionDomain', () => {
    let stored: IDiscord;
    const discordRepository = {
        findOneByEventId: vi.fn(),
        updateByEventId: vi.fn(),
    };
    const layoutRepository = { findOneById: vi.fn() };
    const eventDomain = { getOneById: vi.fn() };
    const mcid = {
        createCategory: vi.fn(),
        createChannel: vi.fn(),
        createRole: vi.fn(),
        createInvite: vi.fn(),
        createScheduledEvent: vi.fn(),
    };
    const domain = new DiscordProvisionDomain(
        discordRepository as unknown as DiscordRepository,
        layoutRepository as unknown as DiscordLayoutRepository,
        eventDomain as unknown as EventDomain,
        mcid as unknown as McidDiscordService,
        new DiscordUtil(),
    );

    function mockCategoryIds(): void {
        mcid.createCategory.mockImplementation(
            async (_server: string, dto: { name: string }) => ({
                id: `cat-${dto.name}`,
            }),
        );
    }

    function mockChannelIds(): void {
        mcid.createChannel.mockImplementation(
            async (
                _server: string,
                dto: { name: string; parentId: string },
            ) => ({
                id: `chan-${dto.parentId}/${dto.name}`,
            }),
        );
    }

    function mockCreatedIds(): void {
        mockCategoryIds();
        mockChannelIds();
        mcid.createRole.mockImplementation(
            async (_server: string, dto: { name: string }) => ({
                id: `role-${dto.name}`,
            }),
        );
        mcid.createInvite.mockResolvedValue({
            code: 'abc123',
            url: 'https://discord.gg/abc123',
        });
    }

    beforeEach(() => {
        vi.resetAllMocks();
        stored = linked;
        eventDomain.getOneById.mockResolvedValue(event);
        layoutRepository.findOneById.mockResolvedValue(layout);
        discordRepository.findOneByEventId.mockImplementation(
            async () => stored,
        );
        discordRepository.updateByEventId.mockImplementation(
            async (_eventId: string, patch: IDiscordPatch) => {
                stored = { ...stored, ...patch };

                return stored;
            },
        );
    });

    describe('provision', () => {
        it('creates every category with its own channels, then roles and the invite, and stores their ids', async () => {
            mockCreatedIds();

            const result = await domain.provision(eventId, layoutId);

            expect(mcid.createCategory).toHaveBeenCalledTimes(2);
            expect(mcid.createCategory).toHaveBeenCalledWith(
                linked.guildId,
                expect.objectContaining({ name: 'Hackathon' }),
            );
            expect(mcid.createCategory).toHaveBeenCalledWith(
                linked.guildId,
                expect.objectContaining({ name: 'Hackathon staff' }),
            );
            expect(mcid.createChannel).toHaveBeenCalledTimes(5);
            expect(mcid.createChannel).toHaveBeenCalledWith(
                linked.guildId,
                expect.objectContaining({
                    name: 'lounge',
                    type: 'voice',
                    parentId: 'cat-Hackathon',
                }),
            );
            expect(mcid.createChannel).toHaveBeenCalledWith(
                linked.guildId,
                expect.objectContaining({
                    name: 'planning',
                    type: 'text',
                    parentId: 'cat-Hackathon staff',
                }),
            );
            expect(mcid.createRole).toHaveBeenCalledTimes(2);
            expect(mcid.createRole).toHaveBeenCalledWith(
                linked.guildId,
                expect.objectContaining({
                    name: 'Hackathon staff',
                    color: 0xff0000,
                }),
            );
            expect(mcid.createInvite).toHaveBeenCalledTimes(1);
            expect(mcid.createInvite).toHaveBeenCalledWith(
                linked.guildId,
                'chan-cat-Hackathon/welcome',
                expect.objectContaining({ idempotencyKey: expect.any(String) }),
            );
            expect(result).toMatchObject({
                categoryId: 'cat-Hackathon',
                inviteUrl: 'https://discord.gg/abc123',
                resources: {
                    categories: [
                        {
                            name: 'Hackathon',
                            id: 'cat-Hackathon',
                            channels: [
                                {
                                    name: 'welcome',
                                    id: 'chan-cat-Hackathon/welcome',
                                    type: 'text',
                                },
                                {
                                    name: 'help',
                                    id: 'chan-cat-Hackathon/help',
                                    type: 'text',
                                },
                                {
                                    name: 'lounge',
                                    id: 'chan-cat-Hackathon/lounge',
                                    type: 'voice',
                                },
                            ],
                        },
                        {
                            name: 'Hackathon staff',
                            id: 'cat-Hackathon staff',
                            channels: [
                                {
                                    name: 'planning',
                                    id: 'chan-cat-Hackathon staff/planning',
                                    type: 'text',
                                },
                                {
                                    name: 'help',
                                    id: 'chan-cat-Hackathon staff/help',
                                    type: 'text',
                                },
                            ],
                        },
                    ],
                    roles: [
                        { name: 'Hackathon staff', id: 'role-Hackathon staff' },
                        {
                            name: 'Hackathon mentor',
                            id: 'role-Hackathon mentor',
                        },
                    ],
                },
            });
            expect(result.provisionedAt).toBeInstanceOf(Date);
        });

        it('sends a distinct idempotency key with every MCID write', async () => {
            mockCreatedIds();

            await domain.provision(eventId, layoutId);

            const keys = [
                ...mcid.createCategory.mock.calls.map(call => call[1]),
                ...mcid.createChannel.mock.calls.map(call => call[1]),
                ...mcid.createRole.mock.calls.map(call => call[1]),
                ...mcid.createInvite.mock.calls.map(call => call[2]),
            ].map(dto => dto.idempotencyKey);

            expect(keys).toHaveLength(10);
            expect(new Set(keys).size).toBe(10);
        });

        it('keeps the invite given when the server was linked', async () => {
            mockCreatedIds();
            stored = { ...linked, inviteUrl: 'https://discord.gg/mine' };

            const result = await domain.provision(eventId, layoutId);

            expect(mcid.createInvite).not.toHaveBeenCalled();
            expect(result.inviteUrl).toBe('https://discord.gg/mine');
        });

        it('creates no invite when the layout has only voice channels', async () => {
            mockCreatedIds();
            layoutRepository.findOneById.mockResolvedValue({
                ...layout,
                definition: {
                    ...layout.definition,
                    categories: [
                        {
                            name: '{event}',
                            channels: [{ name: 'lounge', type: 'voice' }],
                        },
                    ],
                },
            });

            const result = await domain.provision(eventId, layoutId);

            expect(mcid.createInvite).not.toHaveBeenCalled();
            expect(result.inviteUrl).toBeNull();
            expect(result.provisionedAt).toBeInstanceOf(Date);
        });

        it('stores what exists when MCID fails midway, then a retry creates nothing twice', async () => {
            mockCreatedIds();
            mcid.createChannel
                .mockResolvedValueOnce({ id: 'chan-welcome' })
                .mockResolvedValueOnce({ id: 'chan-help' })
                .mockRejectedValueOnce(new McidUnavailableException());

            await expect(
                domain.provision(eventId, layoutId),
            ).rejects.toBeInstanceOf(McidUnavailableException);
            expect(stored.categoryId).toBe('cat-Hackathon');
            expect(
                stored.resources.categories[0]?.channels.map(item => item.name),
            ).toEqual(['welcome', 'help']);
            expect(stored.provisionedAt).toBeNull();

            mockChannelIds();
            const result = await domain.provision(eventId, layoutId);

            expect(mcid.createCategory).toHaveBeenCalledTimes(2);
            const createdNames = mcid.createChannel.mock.calls.map(
                call => call[1].name,
            );
            expect(createdNames).toEqual([
                'welcome',
                'help',
                'lounge',
                'lounge',
                'planning',
                'help',
            ]);
            expect(result.resources.categories).toHaveLength(2);
            expect(
                result.resources.categories.flatMap(item => item.channels),
            ).toHaveLength(5);
            expect(result.provisionedAt).toBeInstanceOf(Date);
        });

        it('answers that MCID cannot do it yet when the endpoint is missing', async () => {
            mcid.createCategory.mockRejectedValue(
                new McidResponseException(404),
            );

            await expect(
                domain.provision(eventId, layoutId),
            ).rejects.toBeInstanceOf(DiscordMcidUnavailableException);
        });

        it('lets any other MCID refusal through', async () => {
            const refusal = new McidResponseException(409);
            mcid.createCategory.mockRejectedValue(refusal);

            await expect(domain.provision(eventId, layoutId)).rejects.toBe(
                refusal,
            );
        });

        it('rejects an event with no link', async () => {
            stored = null as unknown as IDiscord;

            await expect(
                domain.provision(eventId, layoutId),
            ).rejects.toBeInstanceOf(DiscordNotLinkedException);
            expect(mcid.createCategory).not.toHaveBeenCalled();
        });

        it('rejects an event that is already provisioned', async () => {
            stored = { ...linked, provisionedAt: new Date() };

            await expect(
                domain.provision(eventId, layoutId),
            ).rejects.toBeInstanceOf(DiscordAlreadyProvisionedException);
            expect(mcid.createCategory).not.toHaveBeenCalled();
        });

        it('rejects an unknown layout template', async () => {
            layoutRepository.findOneById.mockResolvedValue(null);

            await expect(
                domain.provision(eventId, layoutId),
            ).rejects.toBeInstanceOf(DiscordLayoutNotFoundException);
            expect(mcid.createCategory).not.toHaveBeenCalled();
        });

        it('rejects an unknown event', async () => {
            eventDomain.getOneById.mockRejectedValue(
                new EventNotFoundException(),
            );

            await expect(
                domain.provision(eventId, layoutId),
            ).rejects.toBeInstanceOf(EventNotFoundException);
            expect(discordRepository.findOneByEventId).not.toHaveBeenCalled();
        });
    });

    describe('createScheduledEvent', () => {
        // The fixture event is in December 2026: pin "now" before it.
        beforeEach(() => {
            vi.useFakeTimers({
                now: new Date('2026-11-01T00:00:00Z'),
                toFake: ['Date'],
            });
        });
        afterEach(() => {
            vi.useRealTimers();
        });

        it('creates the Discord event from the event and stores its id', async () => {
            mcid.createScheduledEvent.mockResolvedValue({ id: 'sched-1' });

            const result = await domain.createScheduledEvent(eventId);

            expect(mcid.createScheduledEvent).toHaveBeenCalledWith(
                linked.guildId,
                {
                    name: 'Hackathon',
                    description: 'A weekend of building',
                    location: 'USTHB',
                    startsAt: '2026-12-05T09:00:00.000Z',
                    endsAt: '2026-12-06T09:00:00.000Z',
                    idempotencyKey: expect.any(String),
                },
            );
            expect(result.scheduledEventId).toBe('sched-1');
        });

        it('sends no description when the event has none', async () => {
            mcid.createScheduledEvent.mockResolvedValue({ id: 'sched-1' });
            eventDomain.getOneById.mockResolvedValue({
                ...event,
                description: '',
            });

            await domain.createScheduledEvent(eventId);

            expect(mcid.createScheduledEvent.mock.calls[0]?.[1]).toMatchObject({
                description: undefined,
            });
        });

        it('cuts the name, description and location to what MCID accepts', async () => {
            mcid.createScheduledEvent.mockResolvedValue({ id: 'sched-1' });
            eventDomain.getOneById.mockResolvedValue({
                ...event,
                name: 'n'.repeat(120),
                description: 'd'.repeat(4000),
                location: 'l'.repeat(200),
            });

            await domain.createScheduledEvent(eventId);

            expect(mcid.createScheduledEvent.mock.calls[0]?.[1]).toMatchObject({
                name: 'n'.repeat(100),
                description: 'd'.repeat(1000),
                location: 'l'.repeat(100),
            });
        });

        it('creates nothing twice when the Discord event already exists', async () => {
            stored = { ...linked, scheduledEventId: 'sched-1' };

            const result = await domain.createScheduledEvent(eventId);

            expect(mcid.createScheduledEvent).not.toHaveBeenCalled();
            expect(result.scheduledEventId).toBe('sched-1');
        });

        it('rejects an event with no link', async () => {
            stored = null as unknown as IDiscord;

            await expect(
                domain.createScheduledEvent(eventId),
            ).rejects.toBeInstanceOf(DiscordNotLinkedException);
        });

        it('rejects an event that has already started, without calling MCID', async () => {
            vi.setSystemTime(new Date('2026-12-05T10:00:00Z'));

            await expect(
                domain.createScheduledEvent(eventId),
            ).rejects.toBeInstanceOf(
                DiscordScheduledEventInvalidDatesException,
            );
            expect(mcid.createScheduledEvent).not.toHaveBeenCalled();
        });

        it('rejects an event that ends when it starts, without calling MCID', async () => {
            eventDomain.getOneById.mockResolvedValue({
                ...event,
                endsAt: event.startsAt,
            });

            await expect(
                domain.createScheduledEvent(eventId),
            ).rejects.toBeInstanceOf(
                DiscordScheduledEventInvalidDatesException,
            );
            expect(mcid.createScheduledEvent).not.toHaveBeenCalled();
        });

        it('answers that MCID refuses the server when MCID answers 403', async () => {
            mcid.createScheduledEvent.mockRejectedValue(
                new McidUnauthorizedException(),
            );

            await expect(
                domain.createScheduledEvent(eventId),
            ).rejects.toBeInstanceOf(DiscordMcidForbiddenException);
        });

        it('answers that MCID cannot do it yet when the endpoint is missing', async () => {
            mcid.createScheduledEvent.mockRejectedValue(
                new McidResponseException(501),
            );

            await expect(
                domain.createScheduledEvent(eventId),
            ).rejects.toBeInstanceOf(DiscordMcidUnavailableException);
        });
    });
});

describe('DiscordProvisionDomain against the fake MCID', () => {
    let server: FakeMcidServer;
    let stored: IDiscord;
    let domain: DiscordProvisionDomain;

    beforeAll(async () => {
        server = new FakeMcidServer();
        const baseUrl = await server.start();
        const config = {
            getOrThrow: vi.fn().mockReturnValue({
                baseUrl,
                apiKey: 'test_api_key',
                projectId: 'proj_123',
                serverId: 'serv_123',
                redirectUri: 'http://localhost:3000/callback',
                timeoutMs: 2000,
            }),
        } as unknown as ConfigService;
        const mcidDiscordService = new RealMcidDiscordService(
            new McidHttpService(config),
        );
        const discordRepository = {
            findOneByEventId: async () => stored,
            updateByEventId: async (_eventId: string, patch: IDiscordPatch) => {
                stored = { ...stored, ...patch };

                return stored;
            },
        };
        domain = new DiscordProvisionDomain(
            discordRepository as unknown as DiscordRepository,
            {
                findOneById: async () => layout,
            } as unknown as DiscordLayoutRepository,
            {
                getOneById: async () => event,
            } as unknown as EventDomain,
            mcidDiscordService,
            new DiscordUtil(),
        );
    });

    afterAll(async () => {
        await server.stop();
    });

    beforeEach(() => {
        stored = linked;
        server.clearOverride();
        // The fixture event is in December 2026: pin "now" before it (Date only, the HTTP timers stay real).
        vi.useFakeTimers({
            now: new Date('2026-11-01T00:00:00Z'),
            toFake: ['Date'],
        });
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('provisions an event with distinct ids and an invite link', async () => {
        const result = await domain.provision(eventId, layoutId);

        const ids = [
            ...result.resources.categories.map(item => item.id),
            ...result.resources.categories.flatMap(item =>
                item.channels.map(channel => channel.id),
            ),
            ...result.resources.roles.map(item => item.id),
        ];
        expect(new Set(ids).size).toBe(9);
        expect(result.inviteUrl).toMatch(/^https:\/\/discord\.gg\//);
        expect(result.provisionedAt).toBeInstanceOf(Date);
    });

    it('creates the scheduled event', async () => {
        const result = await domain.createScheduledEvent(eventId);

        expect(result.scheduledEventId).toMatch(/^fake_/);
    });

    it('answers that MCID cannot do it yet while it has no such endpoint', async () => {
        server.setOverride(404, { error: 'Not found' });

        await expect(
            domain.provision(eventId, layoutId),
        ).rejects.toBeInstanceOf(DiscordMcidUnavailableException);
    });
});
