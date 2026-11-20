import { describe, expect, it } from 'vitest'
import { EnumDiscordStatusCodeError } from '@hr-event/contracts'
import {
  toDiscordError,
  toDiscordLayout,
  toDiscordLayoutDto,
  toEventDiscord,
  toLinkDiscordDto,
} from '@/features/discord/api/mappers'
import { ApiError } from '@/shared/types'
import {
  discordDto,
  discordLayoutDto,
  provisionedDiscordDto,
} from '../../../mocks/handlers'

const apiError = (status: number, body?: unknown) =>
  new ApiError(status, 'Request failed', body)

describe('toEventDiscord', () => {
  it('keeps null for an event with no Discord', () => {
    expect(toEventDiscord(null)).toBeNull()
  })

  it('maps a linked Discord with nothing created yet', () => {
    expect(toEventDiscord(discordDto)).toEqual({
      eventId: discordDto.eventId,
      guildId: '900000000000000001',
      inviteUrl: null,
      scheduledEventId: null,
      provisionedAt: null,
      status: 'linked',
      categories: [],
      roles: [],
    })
  })

  it('turns provisionedAt into a Date and reports a finished run', () => {
    const discord = toEventDiscord(provisionedDiscordDto)
    expect(discord?.status).toBe('provisioned')
    expect(discord?.provisionedAt).toEqual(new Date('2026-11-25T10:00:00.000Z'))
    expect(discord?.categories[0]?.channels).toEqual([
      { id: '920000000000000003', name: 'announcements', type: 'text' },
      { id: '920000000000000004', name: 'voice-room', type: 'voice' },
    ])
    expect(discord?.roles).toEqual([
      { id: '930000000000000005', name: 'Participant' },
    ])
  })

  it('reports a run that stopped midway when items exist without the stamp', () => {
    expect(
      toEventDiscord({ ...provisionedDiscordDto, provisionedAt: null })?.status,
    ).toBe('partial')
    expect(
      toEventDiscord({
        ...discordDto,
        roles: [{ id: '930000000000000005', name: 'Participant' }],
      })?.status,
    ).toBe('partial')
  })
})

describe('toLinkDiscordDto', () => {
  it('trims the fields and sends an empty invite as null', () => {
    expect(
      toLinkDiscordDto({ guildId: ' 900000000000000001 ', inviteUrl: '  ' }),
    ).toEqual({ guildId: '900000000000000001', inviteUrl: null })
    expect(
      toLinkDiscordDto({
        guildId: '900000000000000001',
        inviteUrl: 'https://discord.gg/abc123',
      }),
    ).toEqual({
      guildId: '900000000000000001',
      inviteUrl: 'https://discord.gg/abc123',
    })
  })
})

describe('toDiscordLayout', () => {
  it('keeps the definition and turns updatedAt into a Date', () => {
    expect(toDiscordLayout(discordLayoutDto)).toEqual({
      id: discordLayoutDto.id,
      name: 'Hackathon',
      definition: discordLayoutDto.definition,
      updatedBy: 'Sara B.',
      updatedAt: new Date('2026-11-08T09:00:00.000Z'),
    })
  })

  it('never shares arrays with the wire data', () => {
    const layout = toDiscordLayout(discordLayoutDto)
    expect(layout.definition.categories).not.toBe(
      discordLayoutDto.definition.categories,
    )
    expect(layout.definition.roles).not.toBe(discordLayoutDto.definition.roles)
  })
})

describe('toDiscordLayoutDto', () => {
  it('trims the name and leaves the colour key out of a role without one', () => {
    const dto = toDiscordLayoutDto({
      name: '  Hackathon  ',
      definition: discordLayoutDto.definition,
    })
    expect(dto.name).toBe('Hackathon')
    expect(dto.definition.roles[0]).toEqual({
      name: 'Participant',
      color: 0x5865f2,
    })
    expect(dto.definition.roles[1]).toEqual({ name: 'Mentor' })
    expect(Object.keys(dto.definition.roles[1] ?? {})).toEqual(['name'])
  })
})

describe('toDiscordError', () => {
  it('flags the MCID endpoint that is not available yet', () => {
    const error = toDiscordError(
      apiError(503, {
        statusCode: EnumDiscordStatusCodeError.mcidEndpointUnavailable,
      }),
    )
    expect(error.unavailable).toBe(true)
    expect(error.message).toMatch(/cannot do this on Discord yet/)
  })

  it('words each known refusal by its statusCode', () => {
    expect(
      toDiscordError(
        apiError(409, { statusCode: EnumDiscordStatusCodeError.notLinked }),
      ).message,
    ).toBe('Link a Discord server to this event first.')
    expect(
      toDiscordError(
        apiError(409, {
          statusCode: EnumDiscordStatusCodeError.alreadyProvisioned,
        }),
      ).message,
    ).toBe('This event’s Discord is already set up.')
    expect(
      toDiscordError(
        apiError(404, {
          statusCode: EnumDiscordStatusCodeError.layoutNotFound,
        }),
      ).message,
    ).toBe('This layout template no longer exists.')
  })

  it('words the scheduled-event refusals instead of the generic failure', () => {
    expect(
      toDiscordError(
        apiError(502, { statusCode: EnumDiscordStatusCodeError.mcidForbidden }),
      ).message,
    ).toMatch(/does not let the platform manage this Discord server/)
    expect(
      toDiscordError(
        apiError(400, {
          statusCode: EnumDiscordStatusCodeError.scheduledEventInvalidDates,
        }),
      ).message,
    ).toMatch(/only schedules events that have not started yet/)
  })

  it('puts a taken template name under the name field', () => {
    expect(
      toDiscordError(
        apiError(409, {
          statusCode: EnumDiscordStatusCodeError.layoutNameTaken,
        }),
      ),
    ).toEqual({
      message: 'A layout template with this name already exists.',
      fields: { name: 'A layout template with this name already exists.' },
      unavailable: false,
    })
  })

  it('keeps the first message per field on invalid input', () => {
    expect(
      toDiscordError(
        apiError(400, {
          errors: [
            { path: 'guildId', message: 'Invalid guild id' },
            { path: 'guildId', message: 'Second message' },
            { path: 'inviteUrl', message: 'Invalid invite' },
          ],
        }),
      ),
    ).toEqual({
      message: 'Check the highlighted fields.',
      fields: { guildId: 'Invalid guild id', inviteUrl: 'Invalid invite' },
      unavailable: false,
    })
  })

  it('words the network, permission, server and unknown failures', () => {
    expect(toDiscordError(apiError(0)).message).toMatch(/cannot be reached/)
    expect(toDiscordError(apiError(403)).message).toBe(
      'You do not have permission to do this.',
    )
    expect(toDiscordError(apiError(502)).message).toMatch(/did not answer/)
    expect(toDiscordError(new Error('boom')).message).toBe(
      'Something went wrong. Try again.',
    )
    expect(toDiscordError(apiError(500)).unavailable).toBe(false)
  })
})
