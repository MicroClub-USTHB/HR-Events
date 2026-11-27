import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import {
  MemberDecisionButtons,
  TeamDecisionBar,
  TeamDecisionScope,
} from '@/features/review'
import { apiUrl, corsHeaders } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { mockDecideResponseDto } from '../../../mocks/review'
import { server } from '../../../mocks/server'

const members = [
  { id: 'a', name: 'Amine', decided: false },
  { id: 'b', name: 'Lina', decided: false },
  { id: 'c', name: 'Omar', decided: true },
]

function ui(onDecided = vi.fn(), readOnly = false) {
  return (
    <TeamDecisionScope eventId="e1" onDecided={onDecided} readOnly={readOnly}>
      <TeamDecisionBar members={members} />
      <MemberDecisionButtons member={{ id: 'c', name: 'Omar' }} />
    </TeamDecisionScope>
  )
}

describe('TeamDecision', () => {
  it('accepts every undecided member at once with the note as the reason, then reports it', async () => {
    const user = userEvent.setup()
    let body: unknown
    server.use(
      http.post(
        `${apiUrl}/v1/staff/review/decide-bulk`,
        async ({ request }) => {
          body = await request.json()
          return HttpResponse.json(
            {
              data: {
                results: [
                  { ok: true, decision: mockDecideResponseDto },
                  { ok: true, decision: mockDecideResponseDto },
                ],
              },
            },
            { headers: corsHeaders },
          )
        },
      ),
    )
    const onDecided = vi.fn()
    await renderWithRouter(ui(onDecided), { permissions: ['events.review'] })

    await user.type(screen.getByRole('textbox'), 'Strong team')
    await user.click(screen.getByRole('button', { name: /^Accept team \(2\)/ }))

    await vi.waitFor(() => expect(onDecided).toHaveBeenCalled())
    expect(body).toEqual({
      items: [
        { eventPersonId: 'a', outcome: 'accepted', reason: 'Strong team' },
        { eventPersonId: 'b', outcome: 'accepted', reason: 'Strong team' },
      ],
    })
    expect(onDecided).toHaveBeenCalledWith({
      outcome: 'accepted',
      note: 'Strong team',
      names: ['Amine', 'Lina'],
      scope: 'team',
    })
  })

  it('asks for a reason before rejecting the team and sends nothing', async () => {
    const user = userEvent.setup()
    const onDecided = vi.fn()
    await renderWithRouter(ui(onDecided), { permissions: ['events.review'] })

    await user.click(screen.getByRole('button', { name: 'Reject team' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Write why before rejecting.',
    )
    expect(onDecided).not.toHaveBeenCalled()
  })

  it('decides one member on their own from the member buttons', async () => {
    const user = userEvent.setup()
    let body: { items: unknown[] } | undefined
    server.use(
      http.post(
        `${apiUrl}/v1/staff/review/decide-bulk`,
        async ({ request }) => {
          body = (await request.json()) as { items: unknown[] }
          return HttpResponse.json(
            {
              data: {
                results: [{ ok: true, decision: mockDecideResponseDto }],
              },
            },
            { headers: corsHeaders },
          )
        },
      ),
    )
    await renderWithRouter(ui(), { permissions: ['events.review'] })

    await user.click(screen.getByRole('button', { name: 'Waitlist Omar' }))

    await vi.waitFor(() => expect(body?.items).toHaveLength(1))
  })

  it('marks where a decided member stands and still lets HR change it', async () => {
    const user = userEvent.setup()
    let body: { items: { outcome: string }[] } | undefined
    server.use(
      http.post(
        `${apiUrl}/v1/staff/review/decide-bulk`,
        async ({ request }) => {
          body = (await request.json()) as typeof body
          return HttpResponse.json(
            {
              data: {
                results: [{ ok: true, decision: mockDecideResponseDto }],
              },
            },
            { headers: corsHeaders },
          )
        },
      ),
    )
    await renderWithRouter(
      <TeamDecisionScope eventId="e1">
        <MemberDecisionButtons
          member={{ id: 'c', name: 'Omar', status: 'accepted' }}
        />
      </TeamDecisionScope>,
      { permissions: ['events.review'] },
    )

    expect(screen.getByRole('button', { name: 'Accept Omar' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Reject Omar' }))

    // Rejecting needs a reason: nothing is sent until one is given, but waitlisting an accepted member is free.
    expect(body).toBeUndefined()
    await user.click(screen.getByRole('button', { name: 'Waitlist Omar' }))
    await vi.waitFor(() => expect(body?.items[0]?.outcome).toBe('waitlisted'))
  })

  it('sends a decided member, and then the whole decided team, back to review', async () => {
    const user = userEvent.setup()
    const bodies: { items: { eventPersonId: string }[] }[] = []
    server.use(
      http.post(`${apiUrl}/v1/staff/review/reopen`, async ({ request }) => {
        const body = (await request.json()) as (typeof bodies)[number]
        bodies.push(body)
        return HttpResponse.json(
          { data: { results: body.items.map(() => ({ ok: true })) } },
          { headers: corsHeaders },
        )
      }),
    )
    const onDecided = vi.fn()
    await renderWithRouter(
      <TeamDecisionScope eventId="e1" onDecided={onDecided}>
        <TeamDecisionBar
          members={[
            { id: 'a', name: 'Amine', decided: true },
            { id: 'b', name: 'Lina', decided: true },
          ]}
        />
        <MemberDecisionButtons
          member={{ id: 'a', name: 'Amine', status: 'accepted' }}
        />
      </TeamDecisionScope>,
      { permissions: ['events.review'] },
    )

    await user.click(
      screen.getByRole('button', { name: 'Send Amine back to review' }),
    )
    await vi.waitFor(() => expect(bodies).toHaveLength(1))
    expect(onDecided).toHaveBeenLastCalledWith({
      outcome: 'reopened',
      note: '',
      names: ['Amine'],
      scope: 'member',
    })

    await user.click(
      screen.getByRole('button', { name: 'Send team back to review' }),
    )
    await vi.waitFor(() => expect(bodies).toHaveLength(2))
    expect(bodies[1]?.items.map((item) => item.eventPersonId)).toEqual([
      'a',
      'b',
    ])
  })

  it('shows no buttons on an archived event', async () => {
    await renderWithRouter(ui(vi.fn(), true), {
      permissions: ['events.review'],
    })
    expect(screen.queryByRole('button')).toBeNull()
  })
})
