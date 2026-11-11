import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import type { TeamDto } from '@hr-event/contracts'
import { describe, expect, it, vi } from 'vitest'
import { TeamsCount, TeamsSummary } from '@/features/teams'
import {
  apiUrl,
  corsHeaders,
  eventDto,
  secondTeamDto,
  teamDto,
} from '../../../mocks/handlers'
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

describe('TeamsSummary', () => {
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
      <TeamsSummary eventId={eventDto.id} onOpen={vi.fn()} />,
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

  it('counts the teams and opens the Teams tab', async () => {
    answerTeams([teamDto, secondTeamDto])
    const onOpen = vi.fn()
    await renderWithRouter(
      <TeamsSummary eventId={eventDto.id} onOpen={onOpen} />,
    )

    expect(await screen.findByText('2 participant teams')).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Manage teams' }))
    expect(onOpen).toHaveBeenCalled()
  })

  it('says when the event has no teams', async () => {
    answerTeams([])
    await renderWithRouter(
      <TeamsSummary eventId={eventDto.id} onOpen={vi.fn()} />,
    )

    expect(
      await screen.findByText(
        'No teams yet; an event without teams works as one team.',
      ),
    ).toBeVisible()
  })

  it('points to the Teams tab when the list fails', async () => {
    server.use(
      http.get(
        `${apiUrl}/v1/staff/team/list`,
        () => new HttpResponse(null, { status: 500, headers: corsHeaders }),
      ),
    )
    await renderWithRouter(
      <TeamsSummary eventId={eventDto.id} onOpen={vi.fn()} />,
    )

    expect(
      await screen.findByText(
        'The teams could not be loaded. Open the Teams tab to retry.',
      ),
    ).toBeVisible()
  })
})

describe('TeamsCount', () => {
  it('shows the number of teams', async () => {
    await renderWithRouter(<TeamsCount eventId={eventDto.id} />)

    expect(await screen.findByText('2')).toBeVisible()
  })
})
