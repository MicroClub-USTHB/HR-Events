import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { TeamsBulkBar } from '@/features/review'
import { apiUrl, corsHeaders } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { mockDecideResponseDto } from '../../../mocks/review'
import { server } from '../../../mocks/server'

const teams = [
  {
    id: 't1',
    name: 'One',
    waiting: [
      { id: 'a', name: 'Amine' },
      { id: 'b', name: 'Lina' },
    ],
    answered: [],
  },
  {
    id: 't2',
    name: 'Two',
    waiting: [{ id: 'c', name: 'Omar' }],
    answered: [],
  },
]

describe('TeamsBulkBar', () => {
  it('accepts the waiting people of every ticked team and reports each team on its own', async () => {
    const user = userEvent.setup()
    let body: { items: { eventPersonId: string }[] } | undefined
    server.use(
      http.post(
        `${apiUrl}/v1/staff/review/decide-bulk`,
        async ({ request }) => {
          body = (await request.json()) as typeof body
          return HttpResponse.json(
            {
              data: {
                results: [1, 2, 3].map(() => ({
                  ok: true,
                  decision: mockDecideResponseDto,
                })),
              },
            },
            { headers: corsHeaders },
          )
        },
      ),
    )
    const onDecided = vi.fn()
    const onDone = vi.fn()
    await renderWithRouter(
      <TeamsBulkBar
        eventId="e1"
        teams={teams}
        onDecided={onDecided}
        onDone={onDone}
      />,
      { permissions: ['events.review'] },
    )

    await user.type(screen.getByRole('textbox'), 'Good')
    await user.click(screen.getByRole('button', { name: 'Accept 2 teams (3)' }))

    await vi.waitFor(() => expect(onDone).toHaveBeenCalled())
    expect(body?.items.map((item) => item.eventPersonId)).toEqual([
      'a',
      'b',
      'c',
    ])
    expect(onDecided).toHaveBeenCalledWith('t1', {
      outcome: 'accepted',
      note: 'Good',
      names: ['Amine', 'Lina'],
      scope: 'team',
    })
    expect(onDecided).toHaveBeenCalledWith('t2', {
      outcome: 'accepted',
      note: 'Good',
      names: ['Omar'],
      scope: 'team',
    })
  })

  it('sends the decided people of the ticked teams back to review', async () => {
    const user = userEvent.setup()
    let body: { items: { eventPersonId: string }[] } | undefined
    server.use(
      http.post(`${apiUrl}/v1/staff/review/reopen`, async ({ request }) => {
        body = (await request.json()) as typeof body
        return HttpResponse.json(
          { data: { results: [{ ok: true }, { ok: true }] } },
          { headers: corsHeaders },
        )
      }),
    )
    const onDecided = vi.fn()
    const onDone = vi.fn()
    await renderWithRouter(
      <TeamsBulkBar
        eventId="e1"
        teams={[
          {
            id: 't1',
            name: 'One',
            waiting: [],
            answered: [{ id: 'a', name: 'Amine' }],
          },
          {
            id: 't2',
            name: 'Two',
            waiting: [],
            answered: [{ id: 'c', name: 'Omar' }],
          },
        ]}
        onDecided={onDecided}
        onDone={onDone}
      />,
      { permissions: ['events.review'] },
    )

    await user.click(
      screen.getByRole('button', { name: 'Send back to review 2 teams (2)' }),
    )

    await vi.waitFor(() => expect(onDone).toHaveBeenCalled())
    expect(body?.items.map((item) => item.eventPersonId)).toEqual(['a', 'c'])
    expect(onDecided).toHaveBeenCalledWith('t1', {
      outcome: 'reopened',
      note: '',
      names: ['Amine'],
      scope: 'team',
    })
  })

  it('needs a reason to reject', async () => {
    const user = userEvent.setup()
    await renderWithRouter(
      <TeamsBulkBar
        eventId="e1"
        teams={teams}
        onDecided={vi.fn()}
        onDone={vi.fn()}
      />,
      { permissions: ['events.review'] },
    )
    await user.click(screen.getByRole('button', { name: 'Reject 2 teams (3)' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Write why before rejecting.',
    )
  })
})
