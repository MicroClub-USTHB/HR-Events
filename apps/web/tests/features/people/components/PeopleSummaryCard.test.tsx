import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import type { EventPeopleSummaryDto } from '@hr-event/contracts'
import { PeopleSummaryCard } from '@/features/people/components/PeopleSummaryCard'
import { apiUrl, corsHeaders } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const eventId = '0b9b6c1e-4a7e-4a5e-9c7a-1f2d3e4c5b6a'
const participant = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'participant',
}
const staff = { id: '22222222-2222-4222-8222-222222222222', name: 'staff' }
const workflow = {
  id: '33333333-3333-4333-8333-333333333333',
  name: 'Participants',
  stages: [
    { id: '44444444-4444-4444-8444-444444444444', name: 'Registered' },
    { id: '55555555-5555-4555-8555-555555555555', name: 'Accepted' },
  ],
}

function answer(summary: EventPeopleSummaryDto) {
  server.use(
    http.get(`${apiUrl}/v1/staff/person/summary`, () =>
      HttpResponse.json({ data: summary }, { headers: corsHeaders }),
    ),
  )
}

describe('PeopleSummaryCard', () => {
  it('shows the total, the count per type and the people at each stage', async () => {
    answer({
      total: 5,
      byType: [
        { typeId: staff.id, count: 1 },
        { typeId: participant.id, count: 4 },
      ],
      byStage: [
        { workflowId: workflow.id, stageId: workflow.stages[1]!.id, count: 3 },
        { workflowId: workflow.id, stageId: workflow.stages[0]!.id, count: 1 },
      ],
      unresolvedMismatches: 0,
    })
    await renderWithRouter(
      <PeopleSummaryCard
        eventId={eventId}
        personTypes={[participant, staff]}
        workflows={[workflow]}
        onOpenPeople={vi.fn()}
      />,
    )

    expect(await screen.findByText('people on this event')).toBeVisible()
    expect(screen.getByText('5')).toBeVisible()
    // Types read largest first, in words for screen readers.
    expect(screen.getByText('4 participant, 1 staff')).toBeInTheDocument()
    const stages = screen.getByRole('region', { name: 'Participants stages' })
    expect(stages).toHaveTextContent('Registered1Accepted3')
  })

  it('offers the way to People when nobody is on the event yet', async () => {
    answer({ total: 0, byType: [], byStage: [], unresolvedMismatches: 0 })
    const onOpenPeople = vi.fn()
    await renderWithRouter(
      <PeopleSummaryCard
        eventId={eventId}
        personTypes={[]}
        workflows={[]}
        onOpenPeople={onOpenPeople}
      />,
    )

    const button = await screen.findByRole('button', { name: 'Open People' })
    button.click()
    expect(onOpenPeople).toHaveBeenCalled()
  })
})
