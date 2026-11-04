import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EventsTable } from '@/features/events'
import { toEventPhase, toHrEvent } from '@/features/events/api/mappers'
import { eventDto, phaseDto, secondPhaseDto } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'

const phases = [toEventPhase(phaseDto), toEventPhase(secondPhaseDto)]

function rowOf(name: string) {
  const row = screen.getByText(name).closest('tr')
  if (!row) {
    throw new Error(`no row for ${name}`)
  }
  return within(row)
}

describe('EventsTable', () => {
  it('renders one row per event with its name, location and dates in Algiers time', async () => {
    await renderWithRouter(
      <EventsTable events={[toHrEvent(eventDto)]} phases={phases} />,
    )

    expect(screen.getAllByRole('row')).toHaveLength(2)
    const row = rowOf('Hackathon')
    expect(row.getByText('USTHB')).toBeInTheDocument()
    expect(row.getByText('1 Nov 2026, 10:00')).toBeInTheDocument()
    expect(row.getByText('1 Nov 2026, 19:00')).toBeInTheDocument()
  })

  it('shows the name of the phase the event is in', async () => {
    await renderWithRouter(
      <EventsTable
        events={[toHrEvent({ ...eventDto, phaseId: secondPhaseDto.id })]}
        phases={phases}
      />,
    )

    expect(rowOf('Hackathon').getByText('Registration')).toBeInTheDocument()
  })

  it('says when an event has no phase, or a phase that is gone', async () => {
    await renderWithRouter(
      <EventsTable
        events={[
          toHrEvent(eventDto),
          toHrEvent({
            ...eventDto,
            id: 'f3a1c2d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
            name: 'Old meetup',
            phaseId: '00000000-0000-4000-8000-000000000000',
          }),
        ]}
        phases={phases}
      />,
    )

    expect(rowOf('Hackathon').getByText('No phase')).toBeInTheDocument()
    expect(rowOf('Old meetup').getByText('Unknown phase')).toBeInTheDocument()
  })

  it('marks archived events, in words and not only by colour', async () => {
    await renderWithRouter(
      <EventsTable
        events={[
          toHrEvent({ ...eventDto, archivedAt: '2026-11-02T10:00:00.000Z' }),
        ]}
        phases={phases}
      />,
    )

    expect(rowOf('Hackathon').getByText('Archived')).toBeInTheDocument()
  })

  it('links each name to the event page', async () => {
    await renderWithRouter(
      <EventsTable events={[toHrEvent(eventDto)]} phases={phases} />,
    )

    expect(screen.getByRole('link', { name: 'Hackathon' })).toHaveAttribute(
      'href',
      `/dashboard/events/${eventDto.id}`,
    )
  })
})
