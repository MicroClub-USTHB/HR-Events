/**
 * Longest Discord name (category, channel, role) accepted.
 * @public
 */
export const DiscordNameMaxLength = 100;

/**
 * Most channels one layout template may create.
 * @public
 */
export const DiscordLayoutChannelsMaxLength = 50;

/**
 * Most roles one layout template may create.
 * @public
 */
export const DiscordLayoutRolesMaxLength = 25;

/**
 * Longest layout template name accepted.
 * @public
 */
export const DiscordLayoutNameMaxLength = 120;

/**
 * Shape of a Discord id (snowflake).
 * @public
 */
export const DiscordSnowflakePattern = /^\d{17,20}$/;

/**
 * Shape of a Discord invite link.
 * @public
 */
export const DiscordInviteUrlPattern =
    /^https:\/\/(discord\.gg|discord\.com\/invite)\/[A-Za-z0-9-]+$/;

/**
 * Token in a layout name that provisioning replaces with the event name.
 * @public
 */
export const DiscordEventNameToken = '{event}';

/**
 * MCID answers that mean it has no such Discord endpoint yet.
 * @public
 */
export const DiscordMcidMissingStatuses: readonly number[] = [404, 405, 501];
