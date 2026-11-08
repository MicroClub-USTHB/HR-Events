import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EventsGrid } from '@/features/events'
import { toEventPhase, toHrEvent } from '@/features/events/api/mappers'
import { eventDto, phaseDto, secondPhaseDto } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'

const phases = [toEventPhase(phaseDto), toEventPhase(secondPhaseDto)]

function cardOf(name: string) {
  const card = screen.getByRole('link', { name }).closest('li')
  if (!card) {
    throw new Error(`no card for ${name}`)
  }
  return within(card)
}

describe('EventsGrid', () => {
  it('renders one card per event with its phase, dates in Algiers time and location', async () => {
    await renderWithRouter(
      <EventsGrid
        events={[toHrEvent({ ...eventDto, phaseId: secondPhaseDto.id })]}
        phases={phases}
      />,
    )

    const grid = screen.getByRole('list', { name: 'Events' })
    expect(within(grid).getAllByRole('listitem')).toHaveLength(1)
    const card = cardOf('Hackathon')
    expect(card.getByText('Registration')).toBeInTheDocument()
    // The arrow is for the eye; screen readers read "to".
    const dates = card.getByText('Dates').closest('div')?.querySelector('dd')
    expect(dates).toHaveTextContent('1 Nov 2026, 10:00 →to 1 Nov 2026, 19:00')
    expect(card.getByText('→')).toHaveAttribute('aria-hidden', 'true')
    expect(card.getByText('to')).toHaveClass('sr-only')
    expect(card.getByText('USTHB')).toBeInTheDocument()
    expect(card.getByText('Active')).toBeInTheDocument()
  })

  it('names each fact for screen readers', async () => {
    await renderWithRouter(
      <EventsGrid events={[toHrEvent(eventDto)]} phases={phases} />,
    )

    const card = cardOf('Hackathon')
    expect(card.getByText('Phase')).toHaveClass('sr-only')
    expect(card.getByText('Dates')).toHaveClass('sr-only')
    expect(card.getByText('Location')).toHaveClass('sr-only')
  })

  it('links the event name to its page', async () => {
    await renderWithRouter(
      <EventsGrid events={[toHrEvent(eventDto)]} phases={phases} />,
    )

    expect(screen.getByRole('link', { name: 'Hackathon' })).toHaveAttribute(
      'href',
      `/dashboard/events/${eventDto.id}`,
    )
  })

  it('marks archived events and says when the phase is missing', async () => {
    await renderWithRouter(
      <EventsGrid
        events={[
          toHrEvent({
            ...eventDto,
            phaseId: null,
            archivedAt: '2026-11-02T10:00:00.000Z',
          }),
        ]}
        phases={undefined}
        phasesFailed
      />,
    )

    const card = cardOf('Hackathon')
    expect(card.getByText('Archived')).toBeInTheDocument()
    expect(card.getByText('No phase')).toBeInTheDocument()
  })
})
