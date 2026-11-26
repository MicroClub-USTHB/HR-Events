import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import type {
  DiscordDto,
  DiscordLayoutDto,
  EventPermission,
} from '@hr-event/contracts'
import { describe, expect, it } from 'vitest'
import { DiscordPanel } from '@/features/discord'
import {
  apiUrl,
  corsHeaders,
  discordDto,
  discordLayoutDto,
  eventDto,
  provisionedDiscordDto,
} from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const eventId = eventDto.id

// The Discord state the API answers; a test changes it to mimic what a write did on the server.
function answerDiscord(dto: DiscordDto | null) {
  const state = { current: dto }
  server.use(
    http.get(`${apiUrl}/v1/staff/discord/get/${eventId}`, () =>
      HttpResponse.json({ data: state.current }, { headers: corsHeaders }),
    ),
  )
  return state
}

function answerLayouts(layouts: DiscordLayoutDto[]) {
  server.use(
    http.get(`${apiUrl}/v1/staff/discord-layout/list`, () =>
      HttpResponse.json(
        { data: layouts, total: layouts.length, page: 1, pageSize: 100 },
        { headers: corsHeaders },
      ),
    ),
  )
}

async function renderPanel(permissions: EventPermission[] = ['events.create']) {
  await renderWithRouter(<DiscordPanel eventId={eventId} />, { permissions })
}

describe('DiscordPanel', () => {
  it('says the event has no Discord and offers to link one', async () => {
    await renderPanel()

    expect(await screen.findByText('No Discord for this event')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Link a server' })).toBeVisible()
  })

  it('shows no write controls without events.create', async () => {
    answerDiscord(discordDto)
    await renderPanel(['events.review'])

    expect(await screen.findByText(discordDto.guildId)).toBeVisible()
    expect(
      screen.queryByRole('button', { name: 'Unlink' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Set up the server' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByText('The server’s channels and roles are not set up yet.'),
    ).toBeVisible()
  })

  it('shows an error with a retry when the state cannot be read', async () => {
    server.use(
      http.get(
        `${apiUrl}/v1/staff/discord/get/${eventId}`,
        () => new HttpResponse(null, { status: 500, headers: corsHeaders }),
        { once: true },
      ),
    )
    await renderPanel()

    expect(
      await screen.findByText('The Discord state could not be loaded'),
    ).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('No Discord for this event')).toBeVisible()
  })

  it('checks the server ID, then links the server', async () => {
    let body: unknown
    server.use(
      http.put(
        `${apiUrl}/v1/staff/discord/link/${eventId}`,
        async ({ request }) => {
          body = await request.json()
          return HttpResponse.json(
            { data: discordDto },
            { headers: corsHeaders },
          )
        },
      ),
    )
    await renderPanel()

    await userEvent.click(
      await screen.findByRole('button', { name: 'Link a server' }),
    )
    const dialog = await screen.findByRole('dialog', {
      name: 'Link a Discord server',
    })
    const guildId = within(dialog).getByLabelText(/Server ID/)
    await userEvent.type(guildId, '123')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Link server' }),
    )
    expect(
      await within(dialog).findByText('A server ID is 17 to 20 digits.'),
    ).toBeVisible()
    expect(body).toBeUndefined()

    await userEvent.clear(guildId)
    await userEvent.type(guildId, discordDto.guildId)
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Link server' }),
    )

    expect(
      await screen.findByText('The Discord server is linked.'),
    ).toBeVisible()
    expect(body).toEqual({ guildId: discordDto.guildId, inviteUrl: null })
    expect(screen.getByText(discordDto.guildId)).toBeVisible()
    expect(screen.getByText('Linked')).toBeVisible()
  })

  it('sets up the server from a template and lists what was created', async () => {
    answerDiscord(discordDto)
    let body: unknown
    server.use(
      http.post(
        `${apiUrl}/v1/staff/discord/provision/${eventId}`,
        async ({ request }) => {
          body = await request.json()
          return HttpResponse.json(
            { data: provisionedDiscordDto },
            { headers: corsHeaders },
          )
        },
      ),
    )
    await renderPanel()

    await userEvent.click(
      await screen.findByRole('button', { name: 'Set up the server' }),
    )

    expect(
      await screen.findByText('The Discord server is set up.'),
    ).toBeVisible()
    expect(body).toEqual({ layoutTemplateId: discordLayoutDto.id })
    expect(screen.getByText('announcements')).toBeVisible()
    expect(screen.getByText('voice-room')).toBeVisible()
    expect(screen.getByText('Participant')).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'https://discord.gg/abc123' }),
    ).toHaveAttribute('rel', 'noopener noreferrer')
    expect(
      screen.queryByRole('button', { name: 'Set up the server' }),
    ).not.toBeInTheDocument()
  })

  it('says when MCID cannot set up Discord yet', async () => {
    answerDiscord(discordDto)
    server.use(
      http.post(`${apiUrl}/v1/staff/discord/provision/${eventId}`, () =>
        HttpResponse.json(
          { statusCode: 51905 },
          { status: 503, headers: corsHeaders },
        ),
      ),
    )
    await renderPanel()

    await userEvent.click(
      await screen.findByRole('button', { name: 'Set up the server' }),
    )

    expect(await screen.findByText('Not available yet')).toBeVisible()
    expect(screen.getByText(/cannot do this on Discord yet/)).toBeVisible()
  })

  it('shows what a run created before it stopped, and offers a retry', async () => {
    const state = answerDiscord(discordDto)
    const partial: DiscordDto = {
      ...provisionedDiscordDto,
      inviteUrl: null,
      provisionedAt: null,
      roles: [],
    }
    server.use(
      http.post(`${apiUrl}/v1/staff/discord/provision/${eventId}`, () => {
        // The API saved the category and channels, then MCID failed on the roles.
        state.current = partial
        return HttpResponse.json(
          { statusCode: 50000 },
          { status: 502, headers: corsHeaders },
        )
      }),
    )
    await renderPanel()

    await userEvent.click(
      await screen.findByRole('button', { name: 'Set up the server' }),
    )

    expect(await screen.findByText('The setup stopped midway')).toBeVisible()
    expect(screen.getByText('The setup did not finish')).toBeVisible()
    expect(screen.getByText('announcements')).toBeVisible()
    expect(screen.getByText('Setup unfinished')).toBeVisible()
    expect(
      screen.getByRole('button', { name: 'Retry the setup' }),
    ).toBeVisible()
  })

  it('points to Settings when there is no layout template', async () => {
    answerDiscord(discordDto)
    answerLayouts([])
    await renderPanel()

    expect(
      await screen.findByRole('link', { name: 'Create one in Settings' }),
    ).toHaveAttribute('href', '/dashboard/settings')
  })

  it('creates the scheduled event', async () => {
    answerDiscord(provisionedDiscordDto)
    server.use(
      http.post(`${apiUrl}/v1/staff/discord/scheduled-event/${eventId}`, () =>
        HttpResponse.json(
          {
            data: {
              ...provisionedDiscordDto,
              scheduledEventId: '940000000000000006',
            },
          },
          { headers: corsHeaders },
        ),
      ),
    )
    await renderPanel()

    await userEvent.click(
      await screen.findByRole('button', { name: 'Create the scheduled event' }),
    )

    expect(
      await screen.findByText('The event is on the server’s Discord calendar.'),
    ).toBeVisible()
  })

  it('unlinks after a confirmation', async () => {
    answerDiscord(discordDto)
    let called = false
    server.use(
      http.delete(`${apiUrl}/v1/staff/discord/unlink/${eventId}`, () => {
        called = true
        return HttpResponse.json({ data: discordDto }, { headers: corsHeaders })
      }),
    )
    await renderPanel()

    await userEvent.click(await screen.findByRole('button', { name: 'Unlink' }))
    const dialog = await screen.findByRole('alertdialog', {
      name: 'Unlink the Discord server?',
    })
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Unlink' }),
    )

    expect(
      await screen.findByText('The Discord server is unlinked.'),
    ).toBeVisible()
    expect(called).toBe(true)
    expect(screen.getByText('No Discord for this event')).toBeVisible()
  })
})
