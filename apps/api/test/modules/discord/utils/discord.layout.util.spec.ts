import type { IDiscordLayout } from '@modules/discord/interfaces/discord.layout.interface';
import { DiscordLayoutUtil } from '@modules/discord/utils/discord.layout.util';

describe('DiscordLayoutUtil', () => {
    it('maps a layout to its wire shape with an ISO date', () => {
        const layout: IDiscordLayout = {
            id: '93af3f5f-4a01-4f6a-81a5-5df3d31f2347',
            name: 'Hackathon',
            definition: {
                categories: [
                    {
                        name: '{event}',

                        channels: [{ name: 'general', type: 'text' }],
                    },
                ],
                roles: [],
            },
            updatedBy: '123456789012345678',
            createdAt: new Date('2026-10-01T00:00:00Z'),
            updatedAt: new Date('2026-10-02T08:30:00Z'),
        };

        expect(new DiscordLayoutUtil().mapDto(layout)).toStrictEqual({
            id: layout.id,
            name: 'Hackathon',
            definition: layout.definition,
            updatedBy: '123456789012345678',
            updatedAt: '2026-10-02T08:30:00.000Z',
        });
    });
});
