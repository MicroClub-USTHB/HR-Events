import { screen } from '@testing-library/react'
import type { EventPermission } from '@hr-event/contracts'
import { describe, expect, it, vi } from 'vitest'
import { CheckinPage } from '@/features/checkin'
import { eventDto } from '../../../mocks/handlers'
import { attendanceHandler } from '../../../mocks/checkin'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const events = [
  { id: eventDto.id, name: 'Hackathon' },
  { id: '1c2d3e4f-0000-4000-8000-000000000009', name: 'Workshop' },
]

async function renderPage({
  permissions = ['events.checkin'],
  eventId = eventDto.id,
  eventList = events,
}: {
  permissions?: EventPermission[]
  eventId?: string
  eventList?: typeof events
} = {}) {
  const onEventChange = vi.fn()
  await renderWithRouter(
    <CheckinPage
      events={eventList}
      eventId={eventId}
      filters={{ page: 1, pageSize: 20 }}
      onEventChange={onEventChange}
      onPageChange={() => {}}
    />,
    { permissions },
  )
  return { onEventChange }
}

describe('CheckinPage', () => {
  it('asks for an event before scanning', async () => {
    await renderPage({ eventId: '' })

    expect(screen.getByText('Pick an event to start')).toBeVisible()
    expect(
      screen.queryByRole('button', { name: 'Start camera' }),
    ).not.toBeInTheDocument()
  })

  it('says when there is no event to check in', async () => {
    await renderPage({ eventList: [] })

    expect(screen.getByText('No events to check in')).toBeVisible()
  })

  it('shows the scanner and the attendance together to a volunteer', async () => {
    server.use(attendanceHandler())
    await renderPage()

    expect(screen.getByRole('heading', { name: 'Scanner' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Start camera' })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Attendance' })).toBeVisible()
    expect(await screen.findByText('Sara B.')).toBeVisible()
  })

  it('shows only the attendance to a member who cannot scan', async () => {
    server.use(attendanceHandler())
    await renderPage({ permissions: ['events.create'] })

    expect(
      screen.queryByRole('heading', { name: 'Scanner' }),
    ).not.toBeInTheDocument()
    expect(await screen.findByText('Sara B.')).toBeVisible()
  })
})
