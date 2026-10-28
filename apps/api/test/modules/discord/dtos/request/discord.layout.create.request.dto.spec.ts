import { DiscordLayoutCreateRequestSchema } from '@modules/discord/dtos/request/discord.layout.create.request.dto';

const valid = {
    name: 'Hackathon',
    definition: {
        categoryName: '{event}',
        channels: [
            { name: 'general', type: 'text' },
            { name: 'lounge', type: 'voice' },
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

describe('DiscordLayoutCreateRequestSchema', () => {
    it('accepts a valid layout', () => {
        expect(DiscordLayoutCreateRequestSchema.safeParse(valid).success).toBe(
            true,
        );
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
        ['no channel', withDefinition({ channels: [] })],
        [
            'an unknown channel type',
            withDefinition({ channels: [{ name: 'a', type: 'stage' }] }),
        ],
        [
            'duplicate channel names ignoring case',
            withDefinition({
                channels: [
                    { name: 'General', type: 'text' },
                    { name: 'general', type: 'voice' },
                ],
            }),
        ],
        [
            'duplicate role names',
            withDefinition({ roles: [{ name: 'A' }, { name: 'a' }] }),
        ],
        [
            'a role colour out of range',
            withDefinition({ roles: [{ name: 'A', color: 0x1000000 }] }),
        ],
        ['a missing category name', withDefinition({ categoryName: '' })],
        [
            'more than 50 channels',
            withDefinition({
                channels: Array.from({ length: 51 }, (_, index) => ({
                    name: `c${index}`,
                    type: 'text',
                })),
            }),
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
});
