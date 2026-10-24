import type { InferSelectModel } from 'drizzle-orm';
import type { discordTable } from '@modules/discord/tables/discord.table';

export type IDiscord = InferSelectModel<typeof discordTable>;
