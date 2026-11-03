import { DiscordLinkRequestSchema } from '@modules/discord/dtos/request/discord.link.request.dto';

describe('DiscordLinkRequestSchema', () => {
    it('accepts a guild id alone', () => {
        expect(
            DiscordLinkRequestSchema.safeParse({
                guildId: '900000000000000001',
            }).success,
        ).toBe(true);
    });

    it.each(['https://discord.gg/abc123', 'https://discord.com/invite/abc-1'])(
        'accepts the invite %s',
        inviteUrl => {
            expect(
                DiscordLinkRequestSchema.safeParse({
                    guildId: '900000000000000001',
                    inviteUrl,
                }).success,
            ).toBe(true);
        },
    );

    it('accepts a null invite to clear it', () => {
        expect(
            DiscordLinkRequestSchema.safeParse({
                guildId: '900000000000000001',
                inviteUrl: null,
            }).success,
        ).toBe(true);
    });

    it.each([
        ['a missing guild id', {}],
        ['a guild id that is not numeric', { guildId: 'my-server' }],
        ['a guild id that is too short', { guildId: '12345' }],
        [
            'a script invite',
            { guildId: '900000000000000001', inviteUrl: 'javascript:alert(1)' },
        ],
        [
            'an invite on another host',
            {
                guildId: '900000000000000001',
                inviteUrl: 'https://evil.example/invite/abc',
            },
        ],
        [
            'a plain http invite',
            { guildId: '900000000000000001', inviteUrl: 'http://discord.gg/a' },
        ],
    ])('rejects %s', (_label, body) => {
        expect(DiscordLinkRequestSchema.safeParse(body).success).toBe(false);
    });
});
