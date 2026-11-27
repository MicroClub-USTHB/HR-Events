import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EventsTable } from '@/features/events'
import { toHrEvent } from '@/features/events/api/mappers'
import { eventDto } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'

function rowOf(name: string) {
  const row = screen.getByText(name).closest('tr')
  if (!row) {
    throw new Error(`no row for ${name}`)
  }
  return within(row)
}

describe('EventsTable', () => {
  it('renders one row per event with its name, location and dates in Algiers time', async () => {
    await renderWithRouter(<EventsTable events={[toHrEvent(eventDto)]} />)

    expect(screen.getAllByRole('row')).toHaveLength(2)
    const row = rowOf('Hackathon')
    expect(row.getByText('USTHB')).toBeInTheDocument()
    expect(row.getByText('1 Nov 2026, 10:00')).toBeInTheDocument()
    expect(row.getByText('1 Nov 2026, 19:00')).toBeInTheDocument()
  })

  it('marks archived events, in words and not only by colour', async () => {
    await renderWithRouter(
      <EventsTable
        events={[
          toHrEvent({ ...eventDto, archivedAt: '2026-11-02T10:00:00.000Z' }),
        ]}
      />,
    )

    expect(rowOf('Hackathon').getByText('Archived')).toBeInTheDocument()
  })

  it('links each name to the event page', async () => {
    await renderWithRouter(<EventsTable events={[toHrEvent(eventDto)]} />)

    expect(screen.getByRole('link', { name: 'Hackathon' })).toHaveAttribute(
      'href',
      `/dashboard/events/${eventDto.id}`,
    )
  })
})
