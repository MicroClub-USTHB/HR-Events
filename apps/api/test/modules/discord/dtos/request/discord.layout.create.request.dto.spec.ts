import { DiscordLayoutCreateRequestSchema } from '@modules/discord/dtos/request/discord.layout.create.request.dto';

const channels = (count: number, prefix = 'c') =>
    Array.from({ length: count }, (_, index) => ({
        name: `${prefix}${index}`,
        type: 'text',
    }));

const valid = {
    name: 'Hackathon',
    definition: {
        categories: [
            {
                name: '{event}',
                channels: [
                    { name: 'general', type: 'text' },
                    { name: 'lounge', type: 'voice' },
                ],
            },
            {
                name: '{event} staff',
                channels: [{ name: 'general', type: 'text' }],
            },
        ],
        roles: [{ name: '{event} staff', color: 0xff0000 }],
    },
};

function withDefinition(patch: Record<string, unknown>) {
    return {
        ...valid,
        definition: { ...valid.definition, ...patch },
    };
}

function withCategories(categories: unknown[]) {
    return withDefinition({ categories });
}

describe('DiscordLayoutCreateRequestSchema', () => {
    it('accepts a valid layout with several categories', () => {
        expect(DiscordLayoutCreateRequestSchema.safeParse(valid).success).toBe(
            true,
        );
    });

    it('accepts the same channel name in different categories', () => {
        const parsed = DiscordLayoutCreateRequestSchema.parse(valid);

        expect(parsed.definition.categories).toHaveLength(2);
        expect(
            parsed.definition.categories.map(item => item.channels[0]?.name),
        ).toEqual(['general', 'general']);
    });

    it('trims names', () => {
        const parsed = DiscordLayoutCreateRequestSchema.parse({
            ...valid,
            name: '  Hackathon  ',
        });

        expect(parsed.name).toBe('Hackathon');
    });

    it.each([
        ['an empty name', { ...valid, name: ' ' }],
        ['no category', withCategories([])],
        [
            'a category with no channel',
            withCategories([{ name: 'Empty', channels: [] }]),
        ],
        [
            'an unknown channel type',
            withCategories([
                { name: 'A', channels: [{ name: 'a', type: 'stage' }] },
            ]),
        ],
        [
            'duplicate category names ignoring case',
            withCategories([
                { name: 'Info', channels: channels(1) },
                { name: 'info', channels: channels(1) },
            ]),
        ],
        [
            'duplicate channel names in one category ignoring case',
            withCategories([
                {
                    name: 'A',
                    channels: [
                        { name: 'General', type: 'text' },
                        { name: 'general', type: 'voice' },
                    ],
                },
            ]),
        ],
        [
            'duplicate role names',
            withDefinition({ roles: [{ name: 'A' }, { name: 'a' }] }),
        ],
        [
            'a role colour out of range',
            withDefinition({ roles: [{ name: 'A', color: 0x1000000 }] }),
        ],
        [
            'a missing category name',
            withCategories([{ name: '', channels: channels(1) }]),
        ],
        [
            'more than 10 categories',
            withCategories(
                Array.from({ length: 11 }, (_, index) => ({
                    name: `cat${index}`,
                    channels: channels(1),
                })),
            ),
        ],
        [
            'more than 50 channels in one category',
            withCategories([{ name: 'A', channels: channels(51) }]),
        ],
        [
            'more than 200 channels in total',
            withCategories(
                Array.from({ length: 5 }, (_, index) => ({
                    name: `cat${index}`,
                    channels: channels(41),
                })),
            ),
        ],
        [
            'more than 25 roles',
            withDefinition({
                roles: Array.from({ length: 26 }, (_, index) => ({
                    name: `r${index}`,
                })),
            }),
        ],
    ])('rejects %s', (_label, body) => {
        expect(DiscordLayoutCreateRequestSchema.safeParse(body).success).toBe(
            false,
        );
    });

    it('accepts 10 categories and exactly 200 channels', () => {
        const body = withCategories(
            Array.from({ length: 10 }, (_, index) => ({
                name: `cat${index}`,
                channels: channels(20),
            })),
        );

        expect(DiscordLayoutCreateRequestSchema.safeParse(body).success).toBe(
            true,
        );
    });
});
