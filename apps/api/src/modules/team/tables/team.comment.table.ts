import { index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

// An internal note HR leaves on a team. The author is kept by Discord ID and by the name they had when writing,
// so the note still reads right if MCID cannot be asked later. team_id is validated by the domain.
export const teamCommentTable = pgTable(
    'team_comments',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        teamId: uuid('team_id').notNull(),
        authorDiscordId: text('author_discord_id').notNull(),
        authorName: text('author_name').notNull(),
        body: text('body').notNull(),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        index('team_comments_team_id_created_at_idx').on(
            table.teamId,
            table.createdAt,
        ),
    ],
);
