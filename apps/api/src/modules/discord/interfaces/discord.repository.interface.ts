import type {
    IDiscord,
    IDiscordLinkData,
    IDiscordPatch,
} from '@modules/discord/interfaces/discord.interface';

export interface IDiscordRepository {
    findOneByEventId(eventId: string): Promise<IDiscord | null>;
    upsertByEventId(eventId: string, data: IDiscordLinkData): Promise<IDiscord>;
    updateByEventId(
        eventId: string,
        patch: IDiscordPatch,
    ): Promise<IDiscord | null>;
    deleteOneByEventId(eventId: string): Promise<IDiscord | null>;
}
