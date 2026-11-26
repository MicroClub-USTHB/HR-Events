import { z } from 'zod'
import { EnumDiscordStatusCodeError } from '@hr-event/contracts'
import type {
  CreateDiscordLayoutDto,
  DiscordDto,
  DiscordLayoutDefinitionDto,
  DiscordLayoutDto,
  LinkDiscordDto,
} from '@hr-event/contracts'
import { ApiError } from '@/shared/types'
import type {
  DiscordError,
  DiscordLayout,
  DiscordLayoutDefinition,
  DiscordLayoutInput,
  DiscordStatus,
  EventDiscord,
  LinkDiscordInput,
} from '../types'

// Provisioning saves each item as soon as it is created and stamps provisionedAt only at the end,
// so items without the stamp mean a run that stopped midway.
function toDiscordStatus(dto: DiscordDto): DiscordStatus {
  if (dto.provisionedAt !== null) {
    return 'provisioned'
  }
  return dto.categories.length > 0 || dto.roles.length > 0
    ? 'partial'
    : 'linked'
}

// Field by field, so a new wire field never reaches the UI type unnoticed.
export function toEventDiscord(dto: DiscordDto | null): EventDiscord | null {
  if (dto === null) {
    return null
  }
  return {
    eventId: dto.eventId,
    guildId: dto.guildId,
    inviteUrl: dto.inviteUrl,
    scheduledEventId: dto.scheduledEventId,
    provisionedAt:
      dto.provisionedAt === null ? null : new Date(dto.provisionedAt),
    status: toDiscordStatus(dto),
    categories: dto.categories.map((category) => ({
      id: category.id,
      name: category.name,
      channels: category.channels.map((channel) => ({
        id: channel.id,
        name: channel.name,
        type: channel.type,
      })),
    })),
    roles: dto.roles.map((role) => ({ id: role.id, name: role.name })),
  }
}

// An empty invite field means no invite link, which the API takes as null.
export function toLinkDiscordDto(input: LinkDiscordInput): LinkDiscordDto {
  const inviteUrl = input.inviteUrl.trim()
  return {
    guildId: input.guildId.trim(),
    inviteUrl: inviteUrl === '' ? null : inviteUrl,
  }
}

// Same shape both ways; copied item by item so neither side shares arrays with the other.
// A role without a colour carries no `color` key at all (the API treats the key as optional, not nullable).
function toDefinition(
  definition: DiscordLayoutDefinitionDto | DiscordLayoutDefinition,
): DiscordLayoutDefinition {
  return {
    categories: definition.categories.map((category) => ({
      name: category.name,
      channels: category.channels.map((channel) => ({
        name: channel.name,
        type: channel.type,
      })),
    })),
    roles: definition.roles.map((role) =>
      role.color === undefined
        ? { name: role.name }
        : { name: role.name, color: role.color },
    ),
  }
}

export function toDiscordLayout(dto: DiscordLayoutDto): DiscordLayout {
  return {
    id: dto.id,
    name: dto.name,
    definition: toDefinition(dto.definition),
    updatedBy: dto.updatedBy,
    updatedAt: new Date(dto.updatedAt),
  }
}

export function toDiscordLayoutDto(
  input: DiscordLayoutInput,
): CreateDiscordLayoutDto {
  return { name: input.name.trim(), definition: toDefinition(input.definition) }
}

// The API's error body: a 5-digit statusCode, and per-field errors when the input is invalid.
const errorBodySchema = z.object({
  statusCode: z.number().optional(),
  errors: z
    .array(z.object({ path: z.string(), message: z.string() }))
    .optional(),
})

interface DiscordErrorText {
  message: string
  field?: string
}

// Matched by statusCode, not HTTP status: several share 409 and 404.
const DISCORD_ERRORS: Partial<Record<number, DiscordErrorText>> = {
  [EnumDiscordStatusCodeError.notFound]: {
    message: 'This event has no Discord server linked.',
  },
  [EnumDiscordStatusCodeError.notLinked]: {
    message: 'Link a Discord server to this event first.',
  },
  [EnumDiscordStatusCodeError.alreadyProvisioned]: {
    message: 'This event’s Discord is already set up.',
  },
  [EnumDiscordStatusCodeError.layoutNotFound]: {
    message: 'This layout template no longer exists.',
  },
  [EnumDiscordStatusCodeError.layoutNameTaken]: {
    message: 'A layout template with this name already exists.',
    field: 'name',
  },
  [EnumDiscordStatusCodeError.mcidForbidden]: {
    message:
      'Micro Club ID does not let the platform manage this Discord server. Check the linked server id, and that the server is connected to the platform in Micro Club ID.',
  },
  [EnumDiscordStatusCodeError.scheduledEventInvalidDates]: {
    message:
      'Discord only schedules events that have not started yet and end after they start. Change the event dates, then try again.',
  },
  [EnumDiscordStatusCodeError.mcidEndpointUnavailable]: {
    message:
      'Micro Club ID cannot do this on Discord yet. Linking works; setting up channels, roles and scheduled events will work once it is supported.',
  },
}

const FALLBACK = 'Something went wrong. Try again.'

const failure = (
  message: string,
  extra: Partial<Omit<DiscordError, 'message'>> = {},
): DiscordError => ({ message, fields: {}, unavailable: false, ...extra })

export function toDiscordError(error: unknown): DiscordError {
  if (!(error instanceof ApiError)) {
    return failure(FALLBACK)
  }
  if (error.status === 0) {
    return failure(
      'The server cannot be reached. Check your connection, then retry.',
    )
  }
  if (error.status === 403) {
    return failure('You do not have permission to do this.')
  }

  const body = errorBodySchema.safeParse(error.body)
  const statusCode = body.success ? body.data.statusCode : undefined
  const known =
    statusCode === undefined ? undefined : DISCORD_ERRORS[statusCode]
  if (known) {
    return failure(known.message, {
      fields: known.field ? { [known.field]: known.message } : {},
      unavailable:
        statusCode === EnumDiscordStatusCodeError.mcidEndpointUnavailable,
    })
  }

  // The Discord routes answer invalid input with a 400 (other modules use 422); both carry `errors`.
  const fieldErrors = body.success ? (body.data.errors ?? []) : []
  if (
    (error.status === 400 || error.status === 422) &&
    fieldErrors.length > 0
  ) {
    const fields: Partial<Record<string, string>> = {}
    // The first message per field is the one shown.
    for (const { path, message } of fieldErrors) {
      fields[path] ??= message
    }
    return failure('Check the highlighted fields.', { fields })
  }

  // MCID itself is down or slow: the call can simply be tried again later.
  if (error.status >= 500) {
    return failure(
      'Micro Club ID did not answer. What was already created is kept; try again in a moment.',
    )
  }

  return failure(FALLBACK)
}
