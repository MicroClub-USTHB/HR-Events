// Wire shapes of the Discord link and layout templates (S4): camelCase, ISO-8601 strings.
export interface DiscordResourceDto {
  name: string;
  id: string;
}

export interface DiscordChannelResourceDto extends DiscordResourceDto {
  type: "text" | "voice";
}

export interface DiscordCategoryResourceDto extends DiscordResourceDto {
  channels: DiscordChannelResourceDto[];
}

// The Discord state of an event; the API answers null when the event has no Discord.
// `categoryId` is the first category created.
export interface DiscordDto {
  eventId: string;
  guildId: string;
  inviteUrl: string | null;
  categoryId: string | null;
  scheduledEventId: string | null;
  provisionedAt: string | null;
  categories: DiscordCategoryResourceDto[];
  roles: DiscordResourceDto[];
}

export interface LinkDiscordDto {
  guildId: string;
  inviteUrl?: string | null;
}

export interface ProvisionDiscordDto {
  layoutTemplateId: string;
}

export interface DiscordLayoutChannelDto {
  name: string;
  type: "text" | "voice";
}

export interface DiscordLayoutRoleDto {
  name: string;
  color?: number;
}

export interface DiscordLayoutCategoryDto {
  name: string;
  channels: DiscordLayoutChannelDto[];
}

// `{event}` in a name becomes the event name when the layout is provisioned.
export interface DiscordLayoutDefinitionDto {
  categories: DiscordLayoutCategoryDto[];
  roles: DiscordLayoutRoleDto[];
}

export interface DiscordLayoutDto {
  id: string;
  name: string;
  definition: DiscordLayoutDefinitionDto;
  updatedBy: string;
  updatedAt: string;
}

export interface CreateDiscordLayoutDto {
  name: string;
  definition: DiscordLayoutDefinitionDto;
}

/**
 * `statusCode` in the error body of the Discord endpoints (51900 block).
 * Raised by the API's Discord exceptions and read by the web to word the refusal, so both use this one list.
 * @public
 */
export enum EnumDiscordStatusCodeError {
  notFound = 51900,
  notLinked = 51901,
  alreadyProvisioned = 51902,
  layoutNotFound = 51903,
  layoutNameTaken = 51904,
  mcidEndpointUnavailable = 51905,
  mcidForbidden = 51906,
  scheduledEventInvalidDates = 51907,
}
