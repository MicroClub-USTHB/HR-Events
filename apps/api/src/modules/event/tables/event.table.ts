import { sql } from 'drizzle-orm';
import { boolean, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import type { EnumEventRegistrationStatus } from '@modules/event/enums/event.registration-status.enum';

export const eventTable = pgTable('events', {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
    location: text('location').notNull(),
    description: text('description').notNull().default(''),
    isTeamBased: boolean('is_team_based').notNull().default(false),
    discordInviteUrl: text('discord_invite_url'),
    registrationStatus: text('registration_status')
        .$type<EnumEventRegistrationStatus>()
        .notNull()
        .default(sql`'draft'`),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
        .notNull()
        .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
        .notNull()
        .defaultNow(),
});
