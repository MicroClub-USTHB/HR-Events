import type { InferSelectModel } from 'drizzle-orm';
import type { IDiscordLayoutDefinition } from '@modules/discord/interfaces/discord.layout-definition.interface';
import type { discordLayoutTable } from '@modules/discord/tables/discord.layout.table';

export type IDiscordLayout = InferSelectModel<typeof discordLayoutTable>;

export interface IDiscordLayoutWriteData {
    name: string;
    definition: IDiscordLayoutDefinition;
    updatedBy: string;
}
