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

    expect(
      await screen.findByRole('button', { name: /^Team Alpha/ }),
    ).toBeVisible()
    expect(screen.getByText('Hackathon, track A')).toBeVisible()
    expect(screen.getByText('Byte Busters')).toBeVisible()
    // A team without a description shows none, rather than a placeholder line.
    expect(screen.queryByText('No description')).toBeNull()
    expect(screen.getAllByRole('button', { name: 'New team' })).toHaveLength(1)
  })

  it('opens the first team beside the queue and switches team on a click', async () => {
    const user = userEvent.setup()
    await renderWithRouter(
      <TeamsPanel
        eventId={eventDto.id}
        eventArchived={false}
        members={(teamId) => <p>Members of {teamId}</p>}
      />,
      { permissions: ['events.create'] },
    )

    const detail = await screen.findByRole('region', {
      name: 'Team Team Alpha',
    })
    expect(within(detail).getByText(`Members of ${teamDto.id}`)).toBeVisible()
    expect(
      within(detail).getByRole('button', { name: 'Previous team' }),
    ).toBeDisabled()

    await user.click(screen.getByRole('button', { name: /^Byte Busters/ }))
    expect(
      screen.getByRole('region', { name: 'Team Byte Busters' }),
    ).toBeVisible()
  })

  it('walks the queue with the next button', async () => {
    const user = userEvent.setup()
    await renderWithRouter(
      <TeamsPanel
        eventId={eventDto.id}
        eventArchived={false}
        members={() => <p>Members</p>}
      />,
      { permissions: ['events.create'] },
    )

    await screen.findByRole('region', { name: 'Team Team Alpha' })
    await user.click(screen.getByRole('button', { name: 'Next team' }))
    expect(
      screen.getByRole('region', { name: /^Team (?!Team Alpha)/ }),
    ).toBeVisible()
  })

  it('starts on the teams that need a decision, searches them, and shows the progress', async () => {
    const user = userEvent.setup()
    await renderWithRouter(
      <TeamsPanel
        eventId={eventDto.id}
        eventArchived={false}
        members={() => <p>Members</p>}
        progress={{
          [teamDto.id]: {
            total: 2,
            decided: 1,
            accepted: 1,
            waitlisted: 0,
            rejected: 0,
          },
        }}
      />,
      { permissions: ['events.create'] },
    )

    // Only the team with someone left to decide is listed at first.
    const alpha = await screen.findByRole('button', { name: /^Team Alpha/ })
    expect(alpha).toHaveTextContent('1 to decide')
    expect(screen.queryByRole('button', { name: /^Byte Busters/ })).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Done' }))
    expect(screen.getByText('No team matches.')).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'All' }))
    await user.type(
      screen.getByRole('searchbox', { name: 'Search teams' }),
      'zzz',
    )
    expect(screen.getByText('No team matches.')).toBeVisible()
  })

  it('shows the team notes under its members, for a member who may read them', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/team/comment/list/${teamDto.id}`, () =>
        HttpResponse.json(
          {
            data: [
              {
                id: 'c1',
                teamId: teamDto.id,
                authorDiscordId: '123456789012345678',
                authorName: 'Sara B.',
                body: 'Needs a mentor.',
                createdAt: '2026-11-27T10:00:00.000Z',
              },
            ],
          },
          { headers: corsHeaders },
        ),
      ),
    )
    await renderWithRouter(
      <TeamsPanel
        eventId={eventDto.id}
        eventArchived={false}
        members={() => <p>The members</p>}
      />,
      { permissions: ['events.create'] },
    )

    const detail = await screen.findByRole('region', {
      name: 'Team Team Alpha',
    })
    expect(within(detail).getByText('The members')).toBeVisible()
    expect(await within(detail).findByText('Needs a mentor.')).toBeVisible()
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

    await screen.findByRole('button', { name: /^Team Alpha/ })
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

    await screen.findByRole('button', { name: /^Team Alpha/ })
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
    expect(
      await screen.findByRole('button', { name: /^Team Alpha/ }),
    ).toBeVisible()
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

  describe('a team named on the registration form', () => {
    const waiting: TeamDto = {
      ...teamDto,
      id: '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d',
      name: 'Night Owls',
      description: '',
      approvedAt: null,
    }

    it('says in the queue and on the team that the form does not list it yet', async () => {
      answerTeams([waiting, teamDto])
      await renderPanel()

      const row = await screen.findByRole('button', { name: /^Night Owls/ })
      expect(within(row).getByText('Not on the form')).toBeVisible()
      expect(
        within(screen.getByRole('button', { name: /^Team Alpha/ })).queryByText(
          'Not on the form',
        ),
      ).toBeNull()
      expect(
        screen.getByText(/The registration form does not list this team yet/),
      ).toBeVisible()
    })

    it('shows it on the form once HR approves it', async () => {
      let approvedId: string | undefined
      let stored = waiting
      // The list answers what the API holds, so the read after the approval sees it approved.
      server.use(
        http.get(`${apiUrl}/v1/staff/team/list`, () =>
          HttpResponse.json(
            { data: [stored], total: 1, page: 1, pageSize: 100 },
            { headers: corsHeaders },
          ),
        ),
        http.post<{ id: string }>(
          `${apiUrl}/v1/staff/team/approve/:id`,
          ({ params }) => {
            approvedId = params.id
            stored = { ...waiting, approvedAt: '2026-11-03T10:00:00.000Z' }
            return HttpResponse.json({ data: stored }, { headers: corsHeaders })
          },
        ),
      )
      await renderPanel()

      await userEvent.click(
        await screen.findByRole('button', { name: 'Show on the form' }),
      )

      expect(
        await screen.findByText(
          '“Night Owls” is now on the registration form.',
        ),
      ).toBeVisible()
      expect(approvedId).toBe(waiting.id)
      await waitFor(() =>
        expect(screen.queryByText('Not on the form')).toBeNull(),
      )
      // The button leaves with the approval, so focus goes to the team's heading.
      expect(screen.getByRole('heading', { name: 'Night Owls' })).toHaveFocus()
      expect(
        screen.queryByRole('button', { name: 'Show on the form' }),
      ).toBeNull()
    })

    it('puts a refused approval into words', async () => {
      answerTeams([waiting])
      server.use(
        http.post(`${apiUrl}/v1/staff/team/approve/:id`, () =>
          HttpResponse.json(
            { statusCode: 51102 },
            { status: 409, headers: corsHeaders },
          ),
        ),
      )
      await renderPanel()

      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Show on the form',
        }),
      )

      expect(
        await screen.findByText('An archived team cannot be changed.'),
      ).toBeVisible()
    })

    it('offers no approval without events.create', async () => {
      answerTeams([waiting])
      await renderPanel({ permissions: ['events.review'] })

      const row = await screen.findByRole('button', { name: /^Night Owls/ })
      expect(within(row).getByText('Not on the form')).toBeVisible()
      expect(
        screen.queryByRole('button', { name: 'Show on the form' }),
      ).toBeNull()
    })
  })
})
