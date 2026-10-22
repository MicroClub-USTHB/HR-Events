import { pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core'

// Placeholder table so drizzle-kit has something to generate; replace with the real HR-Events model.
export const events = pgTable('events', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})
