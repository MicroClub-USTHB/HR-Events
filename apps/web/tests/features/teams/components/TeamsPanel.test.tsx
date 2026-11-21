import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import type { EventPermission, TeamDto } from '@hr-event/contracts'
import { describe, expect, it } from 'vitest'
import { TeamsPanel } from '@/features/teams'
import { apiUrl, corsHeaders, eventDto, teamDto } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

function answerTeams(teams: TeamDto[]) {
  server.use(
    http.get(`${apiUrl}/v1/staff/team/list`, () =>
      HttpResponse.json(
        { data: teams, total: teams.length, page: 1, pageSize: 100 },
        { headers: corsHeaders },
      ),
    ),
  )
}

async function renderPanel({
  permissions = ['events.create'],
  eventArchived = false,
}: { permissions?: EventPermission[]; eventArchived?: boolean } = {}) {
  await renderWithRouter(
    <TeamsPanel eventId={eventDto.id} eventArchived={eventArchived} />,
    { permissions },
  )
}

describe('TeamsPanel', () => {
  it('announces team loading once and hides its visual skeleton', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/team/list`, async () => {
        await delay('infinite')
        return HttpResponse.json(
          { data: [], total: 0, page: 1, pageSize: 100 },
          { headers: corsHeaders },
        )
      }),
    )
    await renderWithRouter(
      <TeamsPanel eventId={eventDto.id} eventArchived={false} />,
      { permissions: ['events.create'] },
    )

    const announcements = screen.getAllByRole('status')
    expect(announcements).toHaveLength(1)
    expect(announcements[0]).toHaveTextContent('Loading the teams')
    const skeletons = document.querySelectorAll('[data-slot="skeleton"]')
    expect(skeletons).toHaveLength(1)
    expect(
      document.querySelectorAll('[data-slot="skeleton"][aria-hidden="true"]'),
    ).toHaveLength(skeletons.length)
  })

  it('lists the teams in one list with one New team button', async () => {
    await renderPanel()

    expect(await screen.findByText('Team Alpha')).toBeVisible()
    expect(screen.getByText('Hackathon, track A')).toBeVisible()
    expect(screen.getByText('Byte Busters')).toBeVisible()
    // A team without a description says so.
    expect(screen.getByText('No description')).toBeVisible()
    expect(screen.getAllByRole('button', { name: 'New team' })).toHaveLength(1)
  })

  it('opens and closes a team to show its members', async () => {
    const user = userEvent.setup()
    await renderWithRouter(
      <TeamsPanel
        eventId={eventDto.id}
        eventArchived={false}
        members={(teamId) => <p>Members of {teamId}</p>}
      />,
      { permissions: ['events.create'] },
    )

    const alpha = await screen.findByRole('button', { name: /^Team Alpha/ })
    expect(alpha).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText(`Members of ${teamDto.id}`)).toBeNull()

    await user.click(alpha)
    expect(alpha).toHaveAttribute('aria-expanded', 'true')
    expect(
      within(
        screen.getByRole('region', { name: 'Members of Team Alpha' }),
      ).getByText(`Members of ${teamDto.id}`),
    ).toBeVisible()

    await user.click(alpha)
    expect(alpha).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText(`Members of ${teamDto.id}`)).toBeNull()
  })

  it('shows the empty state when the event has no teams', async () => {
    answerTeams([])
    await renderPanel()

    expect(await screen.findByText('No teams yet')).toBeVisible()
    expect(
      screen.getByText('An event without teams works as one team.'),
    ).toBeVisible()
    expect(screen.getByRole('button', { name: 'New team' })).toBeVisible()
  })

  it('shows no write controls without events.create', async () => {
    await renderPanel({ permissions: ['events.review'] })

    await screen.findByText('Team Alpha')
    expect(
      screen.queryByRole('button', { name: 'New team' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Edit Team Alpha' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Archive Team Alpha' }),
    ).not.toBeInTheDocument()
  })

  it('shows no write controls on an archived event', async () => {
    await renderPanel({ eventArchived: true })

    await screen.findByText('Team Alpha')
    expect(
      screen.queryByRole('button', { name: 'New team' }),
    ).not.toBeInTheDocument()
  })

  it('shows an error with a retry', async () => {
    server.use(
      http.get(
        `${apiUrl}/v1/staff/team/list`,
        () => new HttpResponse(null, { status: 500, headers: corsHeaders }),
        { once: true },
      ),
    )
    await renderPanel()

    expect(
      await screen.findByText('The teams could not be loaded'),
    ).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('Team Alpha')).toBeVisible()
  })

  it('creates a team', async () => {
    let body: unknown
    server.use(
      http.post(`${apiUrl}/v1/staff/team/create`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(
          { data: { ...teamDto, id: 'new', name: 'Team Beta' } },
          { status: 201, headers: corsHeaders },
        )
      }),
    )
    await renderPanel()

    await userEvent.click(
      await screen.findByRole('button', { name: 'New team' }),
    )
    const dialog = await screen.findByRole('dialog', { name: 'New team' })
    await userEvent.type(within(dialog).getByLabelText(/Name/), 'Team Beta')
    await userEvent.type(
      within(dialog).getByLabelText(/Description/),
      'Track B',
    )
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Create team' }),
    )

    expect(await screen.findByText('“Team Beta” is created.')).toBeVisible()
    expect(body).toEqual({
      eventId: eventDto.id,
      name: 'Team Beta',
      description: 'Track B',
    })
  })

  it('shows the first team at once and moves focus to the heading', async () => {
    answerTeams([])
    await renderPanel()

    await userEvent.click(
      await screen.findByRole('button', { name: 'New team' }),
    )
    const dialog = await screen.findByRole('dialog', { name: 'New team' })
    await userEvent.type(within(dialog).getByLabelText(/Name/), 'Team Alpha')
    // The background refresh still answers "no teams": the row must come from the create answer.
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Create team' }),
    )

    expect(await screen.findByText('“Team Alpha” is created.')).toBeVisible()
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Teams' })).toHaveFocus(),
    )
  })

  it('returns focus to New team when the first create is cancelled', async () => {
    answerTeams([])
    await renderPanel()

    const newTeam = await screen.findByRole('button', { name: 'New team' })
    await userEvent.click(newTeam)
    const dialog = await screen.findByRole('dialog', { name: 'New team' })
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Cancel' }),
    )

    await waitFor(() => expect(newTeam).toHaveFocus())
  })

  it('asks for a name before sending anything', async () => {
    await renderPanel()

    await userEvent.click(
      await screen.findByRole('button', { name: 'New team' }),
    )
    const dialog = await screen.findByRole('dialog', { name: 'New team' })
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Create team' }),
    )

    expect(await within(dialog).findByText('Enter a name.')).toBeVisible()
  })

  it('puts a taken name under the name field', async () => {
    server.use(
      http.post(`${apiUrl}/v1/staff/team/create`, () =>
        HttpResponse.json(
          { statusCode: 51101 },
          { status: 409, headers: corsHeaders },
        ),
      ),
    )
    await renderPanel()

    await userEvent.click(
      await screen.findByRole('button', { name: 'New team' }),
    )
    const dialog = await screen.findByRole('dialog', { name: 'New team' })
    await userEvent.type(within(dialog).getByLabelText(/Name/), 'Team Alpha')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Create team' }),
    )

    expect(
      await within(dialog).findByText('The team was not created'),
    ).toBeVisible()
    expect(
      within(dialog).getAllByText(
        'A team with this name already exists in this event.',
      ),
    ).not.toHaveLength(0)
  })

  it('edits a team, sending only what changed', async () => {
    let body: unknown
    server.use(
      http.put(`${apiUrl}/v1/staff/team/update/:id`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(
          { data: { ...teamDto, name: 'Team Gamma' } },
          { headers: corsHeaders },
        )
      }),
    )
    await renderPanel()

    await userEvent.click(
      await screen.findByRole('button', { name: 'Edit Team Alpha' }),
    )
    const dialog = await screen.findByRole('dialog', { name: 'Edit the team' })
    const name = within(dialog).getByLabelText(/Name/)
    await userEvent.clear(name)
    await userEvent.type(name, 'Team Gamma')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Save changes' }),
    )

    expect(await screen.findByText('The changes are saved.')).toBeVisible()
    expect(body).toEqual({ name: 'Team Gamma' })
  })

  it('closes an unchanged edit without a request or a toast', async () => {
    let called = false
    server.use(
      http.put(`${apiUrl}/v1/staff/team/update/:id`, () => {
        called = true
        return HttpResponse.json({ data: teamDto }, { headers: corsHeaders })
      }),
    )
    await renderPanel()

    await userEvent.click(
      await screen.findByRole('button', { name: 'Edit Team Alpha' }),
    )
    const dialog = await screen.findByRole('dialog', { name: 'Edit the team' })
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Save changes' }),
    )

    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Edit the team' }),
      ).not.toBeInTheDocument(),
    )
    expect(screen.queryByText('The changes are saved.')).not.toBeInTheDocument()
    expect(called).toBe(false)
  })

  it('archives a team after a confirmation', async () => {
    let archivedId: string | undefined
    server.use(
      http.post<{ id: string }>(
        `${apiUrl}/v1/staff/team/archive/:id`,
        ({ params }) => {
          archivedId = params.id
          return HttpResponse.json(
            {
              data: {
                ...teamDto,
                archivedAt: '2026-11-03T10:00:00.000Z',
              },
            },
            { headers: corsHeaders },
          )
        },
      ),
    )
    await renderPanel()

    await userEvent.click(
      await screen.findByRole('button', { name: 'Archive Team Alpha' }),
    )
    const dialog = await screen.findByRole('alertdialog', {
      name: 'Archive “Team Alpha”?',
    })
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Archive' }),
    )

    expect(await screen.findByText('“Team Alpha” is archived.')).toBeVisible()
    expect(archivedId).toBe(teamDto.id)
  })
})
