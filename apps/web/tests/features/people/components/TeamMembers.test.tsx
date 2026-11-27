import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { TeamMembers } from '@/features/people'
import {
  apiUrl,
  corsHeaders,
  eventDto,
  participantPersonDto,
  secondTeamDto,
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

  describe('with the workflow stages and teams from the route', () => {
    const stages = {
      [participantPersonDto.stageId]: { name: 'Accepted', kind: 'accepted' },
      'stage-wait': { name: 'Waitlisted', kind: 'waitlisted' },
      'stage-out': { name: 'Rejected', kind: 'rejected' },
    }
    const members = [
      participantPersonDto,
      {
        ...participantPersonDto,
        eventPersonId: 'ep-2',
        name: 'Bilal R.',
        email: 'bilal@example.com',
        stageId: 'stage-wait',
        teamTypedName: 'Alpah',
      },
      {
        ...participantPersonDto,
        eventPersonId: 'ep-3',
        name: 'Chaima D.',
        email: 'chaima@example.com',
        stageId: 'stage-out',
      },
    ]

    function answerMembers() {
      server.use(
        http.get(`${apiUrl}/v1/staff/person/list`, () =>
          HttpResponse.json(
            { data: members, total: members.length, page: 1, pageSize: 100 },
            { headers: corsHeaders },
          ),
        ),
      )
    }

    it('counts the team by status and shows where each member stands', async () => {
      answerMembers()
      await renderWithRouter(
        <TeamMembers
          eventId={eventDto.id}
          teamId={teamDto.id}
          stages={stages}
        />,
        { permissions: ['events.create'] },
      )

      const summary = await screen.findByRole('list', {
        name: 'Members by status',
      })
      expect(summary).toHaveTextContent('1 accepted')
      expect(summary).toHaveTextContent('1 waitlisted')
      expect(summary).toHaveTextContent('1 rejected')
      const rows = within(
        screen.getByRole('list', { name: 'Members' }),
      ).getAllByRole('listitem')
      expect(within(rows[1]).getByText('Waitlisted')).toBeVisible()
    })

    it('asks for every member at once, so the counts are the team', async () => {
      let asked: URLSearchParams | undefined
      server.use(
        http.get(`${apiUrl}/v1/staff/person/list`, ({ request }) => {
          asked = new URL(request.url).searchParams
          return HttpResponse.json(
            { data: members, total: 3, page: 1, pageSize: 100 },
            { headers: corsHeaders },
          )
        }),
      )
      await renderWithRouter(
        <TeamMembers
          eventId={eventDto.id}
          teamId={teamDto.id}
          stages={stages}
        />,
        { permissions: ['events.create'] },
      )

      await screen.findByText('Bilal R.')
      expect(asked?.get('pageSize')).toBe('100')
    })

    it('shows what a member typed when they were matched by similarity', async () => {
      answerMembers()
      await renderWithRouter(
        <TeamMembers
          eventId={eventDto.id}
          teamId={teamDto.id}
          stages={stages}
        />,
        { permissions: ['events.create'] },
      )

      expect(
        await screen.findByText('Typed “Alpah”, matched to this team.'),
      ).toBeVisible()
      expect(screen.getAllByText(/matched to this team/)).toHaveLength(1)
    })

    it('shows no counts until the stages are known', async () => {
      answerMembers()
      await renderWithRouter(
        <TeamMembers eventId={eventDto.id} teamId={teamDto.id} />,
        { permissions: ['events.create'] },
      )

      await screen.findByText('Bilal R.')
      expect(
        screen.queryByRole('list', { name: 'Members by status' }),
      ).not.toBeInTheDocument()
    })

    it('moves a member to another team', async () => {
      answerMembers()
      let sent: { id: string; body: unknown } | undefined
      server.use(
        http.put<{ id: string }>(
          `${apiUrl}/v1/staff/person/assign-team/:id`,
          async ({ params, request }) => {
            sent = { id: params.id, body: await request.json() }
            return HttpResponse.json(
              {
                data: {
                  ...participantPersonDto,
                  eventPersonId: params.id,
                  teamId: secondTeamDto.id,
                },
              },
              { headers: corsHeaders },
            )
          },
        ),
      )
      const user = userEvent.setup()
      await renderWithRouter(
        <TeamMembers
          eventId={eventDto.id}
          teamId={teamDto.id}
          stages={stages}
          teams={[
            { id: teamDto.id, name: teamDto.name },
            { id: secondTeamDto.id, name: secondTeamDto.name },
          ]}
          editable
        />,
        { permissions: ['events.create'] },
      )

      await user.click(
        await screen.findByRole('combobox', { name: 'Move Bilal R. to' }),
      )
      await user.click(
        await screen.findByRole('option', { name: secondTeamDto.name }),
      )

      expect(
        await screen.findByText(`Bilal R. is now in ${secondTeamDto.name}.`),
      ).toBeVisible()
      expect(sent).toEqual({
        id: 'ep-2',
        body: { teamId: secondTeamDto.id },
      })
    })

    it('does not offer the current team as a place to move to', async () => {
      answerMembers()
      const user = userEvent.setup()
      await renderWithRouter(
        <TeamMembers
          eventId={eventDto.id}
          teamId={teamDto.id}
          stages={stages}
          teams={[
            { id: teamDto.id, name: teamDto.name },
            { id: secondTeamDto.id, name: secondTeamDto.name },
          ]}
          editable
        />,
        { permissions: ['events.create'] },
      )

      await user.click(
        await screen.findByRole('combobox', { name: 'Move Bilal R. to' }),
      )

      expect(
        await screen.findByRole('option', { name: 'No team' }),
      ).toBeVisible()
      expect(
        screen.queryByRole('option', { name: teamDto.name }),
      ).not.toBeInTheDocument()
    })

    it('offers no move to a member who cannot edit', async () => {
      answerMembers()
      await renderWithRouter(
        <TeamMembers
          eventId={eventDto.id}
          teamId={teamDto.id}
          stages={stages}
          teams={[{ id: secondTeamDto.id, name: secondTeamDto.name }]}
        />,
        { permissions: ['events.review'] },
      )

      await screen.findByText('Bilal R.')
      expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    })
  })
})
