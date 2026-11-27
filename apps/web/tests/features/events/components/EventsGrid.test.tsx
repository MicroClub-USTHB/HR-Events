import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EventsGrid } from '@/features/events'
import { toHrEvent } from '@/features/events/api/mappers'
import { eventDto } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'

function cardOf(name: string) {
  const card = screen.getByRole('link', { name }).closest('li')
  if (!card) {
    throw new Error(`no card for ${name}`)
  }
  return within(card)
}

describe('EventsGrid', () => {
  it('renders one card per event with its dates in Algiers time and location', async () => {
    await renderWithRouter(<EventsGrid events={[toHrEvent(eventDto)]} />)

    const grid = screen.getByRole('list', { name: 'Events' })
    expect(within(grid).getAllByRole('listitem')).toHaveLength(1)
    const card = cardOf('Hackathon')
    // The arrow is for the eye; screen readers read "to".
    const dates = card.getByText('Dates').closest('div')?.querySelector('dd')
    expect(dates).toHaveTextContent('1 Nov 2026, 10:00 –to 1 Nov 2026, 19:00')
    expect(card.getByText('–')).toHaveAttribute('aria-hidden', 'true')
    expect(card.getByText('to')).toHaveClass('sr-only')
    expect(card.getByText('USTHB')).toBeInTheDocument()
    expect(card.getByText('Active')).toBeInTheDocument()
  })

  it('names each fact for screen readers', async () => {
    await renderWithRouter(<EventsGrid events={[toHrEvent(eventDto)]} />)

    const card = cardOf('Hackathon')
    expect(card.getByText('Dates')).toHaveClass('sr-only')
    expect(card.getByText('Location')).toHaveClass('sr-only')
  })

  it('links the event name to its page', async () => {
    await renderWithRouter(<EventsGrid events={[toHrEvent(eventDto)]} />)

    expect(screen.getByRole('link', { name: 'Hackathon' })).toHaveAttribute(
      'href',
      `/dashboard/events/${eventDto.id}`,
    )
  })

  it('marks archived events', async () => {
    await renderWithRouter(
      <EventsGrid
        events={[
          toHrEvent({
            ...eventDto,
            archivedAt: '2026-11-02T10:00:00.000Z',
          }),
        ]}
      />,
    )

    const card = cardOf('Hackathon')
    expect(card.getByText('Archived')).toBeInTheDocument()
  })
})
