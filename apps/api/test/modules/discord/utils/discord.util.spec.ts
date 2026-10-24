import type { IDiscord } from '@modules/discord/interfaces/discord.interface';
import { DiscordUtil } from '@modules/discord/utils/discord.util';

describe('DiscordUtil', () => {
    it('maps a row to its wire DTO', () => {
        const discord = {
            id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            name: 'Example',
        } as IDiscord;

        expect(new DiscordUtil().mapDto(discord)).toEqual({
            id: discord.id,
            name: 'Example',
        });
    });
});
