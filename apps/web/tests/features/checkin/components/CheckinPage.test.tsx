import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { EventPermission } from '@hr-event/contracts'
import { describe, expect, it, vi } from 'vitest'
import { CheckinPage } from '@/features/checkin'
import type { CheckinView } from '@/features/checkin'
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
  view = 'scan',
  eventList = events,
}: {
  permissions?: EventPermission[]
  eventId?: string
  view?: CheckinView
  eventList?: typeof events
} = {}) {
  const onEventChange = vi.fn()
  const onViewChange = vi.fn()
  await renderWithRouter(
    <CheckinPage
      events={eventList}
      eventId={eventId}
      view={view}
      filters={{ page: 1, pageSize: 20 }}
      onEventChange={onEventChange}
      onViewChange={onViewChange}
      onPageChange={() => {}}
    />,
    { permissions },
  )
  return { onEventChange, onViewChange }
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

  it('opens on the scan tab for a volunteer', async () => {
    await renderPage()

    expect(screen.getByRole('tab', { name: 'Scan' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Start camera' })).toBeVisible()
  })

  it('reports a tab change to the route', async () => {
    const { onViewChange } = await renderPage()

    await userEvent
      .setup()
      .click(screen.getByRole('tab', { name: 'Attendance' }))

    expect(onViewChange).toHaveBeenCalledWith('attendance')
  })

  it('shows only the attendance to a member who cannot scan', async () => {
    server.use(attendanceHandler())
    await renderPage({ permissions: ['events.create'] })

    expect(screen.queryByRole('tab', { name: 'Scan' })).not.toBeInTheDocument()
    expect(await screen.findByText('Sara B.')).toBeVisible()
  })
})
