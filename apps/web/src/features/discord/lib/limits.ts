// Same rules as the API (apps/api discord.constant.ts), so most mistakes are caught before a request.
export const DISCORD_ID_PATTERN = /^\d{17,20}$/
export const DISCORD_INVITE_PATTERN =
  /^https:\/\/(discord\.gg|discord\.com\/invite)\/[A-Za-z0-9-]+$/
export const DISCORD_NAME_MAX = 100
export const LAYOUT_NAME_MAX = 120
export const LAYOUT_CATEGORIES_MAX = 10
export const LAYOUT_CHANNELS_PER_CATEGORY_MAX = 50
export const LAYOUT_CHANNELS_TOTAL_MAX = 200
export const LAYOUT_ROLES_MAX = 25
/** Written in a name, it becomes the event's name when a layout is provisioned. */
export const EVENT_NAME_TOKEN = '{event}'
