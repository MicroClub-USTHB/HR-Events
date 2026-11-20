import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { TeamMembers } from '@/features/people'
import {
  apiUrl,
  corsHeaders,
  eventDto,
  participantPersonDto,
  teamDto,
} from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

describe('TeamMembers', () => {
  it('asks for the people of that team and lists their name and email', async () => {
    let asked: URLSearchParams | undefined
    server.use(
      http.get(`${apiUrl}/v1/staff/person/list`, ({ request }) => {
        asked = new URL(request.url).searchParams
        return HttpResponse.json(
          { data: [participantPersonDto], total: 1, page: 1, pageSize: 20 },
          { headers: corsHeaders },
        )
      }),
    )
    await renderWithRouter(
      <TeamMembers eventId={eventDto.id} teamId={teamDto.id} />,
      { permissions: ['events.create'] },
    )

    expect(await screen.findByText('Amina K.')).toBeVisible()
    expect(screen.getByText('amina@example.com')).toBeVisible()
    expect(asked?.get('eventId')).toBe(eventDto.id)
    expect(asked?.get('teamId')).toBe(teamDto.id)
    // One page holds every member here: no pager.
    expect(screen.queryByRole('navigation')).toBeNull()
  })

  it('says when the team has no members yet', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/person/list`, () =>
        HttpResponse.json(
          { data: [], total: 0, page: 1, pageSize: 20 },
          { headers: corsHeaders },
        ),
      ),
    )
    await renderWithRouter(
      <TeamMembers eventId={eventDto.id} teamId={teamDto.id} />,
      { permissions: ['events.create'] },
    )

    expect(await screen.findByText('No members yet')).toBeVisible()
  })
})
