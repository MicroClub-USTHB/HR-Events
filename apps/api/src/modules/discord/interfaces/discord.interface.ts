import type { InferSelectModel } from 'drizzle-orm';
import type { discordTable } from '@modules/discord/tables/discord.table';

export type IDiscord = InferSelectModel<typeof discordTable>;

export type IDiscordPatch = Partial<
    Pick<
        IDiscord,
        | 'inviteUrl'
        | 'categoryId'
        | 'scheduledEventId'
        | 'resources'
        | 'provisionedAt'
    >
>;

export interface IDiscordLinkData {
    guildId: string;
    inviteUrl: string | null;
}
