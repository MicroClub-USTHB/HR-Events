// UI shapes of an event's Discord space and the layout templates (scope S4).
// The wire shapes (DiscordDto, DiscordLayoutDto) live in @hr-event/contracts.

export type DiscordChannelType = 'text' | 'voice'

export interface DiscordChannel {
  id: string
  name: string
  type: DiscordChannelType
}

export interface DiscordCategory {
  id: string
  name: string
  channels: DiscordChannel[]
}

export interface DiscordRole {
  id: string
  name: string
}

/**
 * Where an event's Discord stands. An event with no Discord has no state at all (`null`), never one of these.
 * - `linked`: a server is attached, nothing was created in it yet.
 * - `partial`: a provisioning stopped midway; what was created is kept and a retry skips it.
 * - `provisioned`: every item of the layout was created.
 */
export type DiscordStatus = 'linked' | 'partial' | 'provisioned'

export interface EventDiscord {
  eventId: string
  guildId: string
  inviteUrl: string | null
  scheduledEventId: string | null
  provisionedAt: Date | null
  status: DiscordStatus
  categories: DiscordCategory[]
  roles: DiscordRole[]
}

export interface LinkDiscordInput {
  guildId: string
  /** Empty means no invite link. */
  inviteUrl: string
}

export interface DiscordLayoutChannel {
  name: string
  type: DiscordChannelType
}

export interface DiscordLayoutCategory {
  name: string
  channels: DiscordLayoutChannel[]
}

export interface DiscordLayoutRole {
  name: string
  /** A 24-bit RGB colour (0xRRGGBB); none means Discord's default. */
  color?: number
}

/** `{event}` in any name becomes the event's name when the layout is provisioned. */
export interface DiscordLayoutDefinition {
  categories: DiscordLayoutCategory[]
  roles: DiscordLayoutRole[]
}

export interface DiscordLayout {
  id: string
  name: string
  definition: DiscordLayoutDefinition
  updatedBy: string
  updatedAt: Date
}

export interface DiscordLayoutInput {
  name: string
  definition: DiscordLayoutDefinition
}

// A failed call put into words: `message` for an alert, `fields` for messages under form fields (by field name).
// `unavailable` is true when MCID does not offer the Discord action yet (only linking works without it).
export interface DiscordError {
  message: string
  fields: Partial<Record<string, string>>
  unavailable: boolean
}
