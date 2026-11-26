import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import type { EventPermission } from '@hr-event/contracts'
import { describe, expect, it, vi } from 'vitest'
import { EventsListPage, EventsListSkeleton } from '@/features/events'
import type { EventFilters, EventsView } from '@/features/events'
import { EventsResultsSkeleton } from '@/features/events/components/EventsListSkeleton'
import {
  apiUrl,
  corsHeaders,
  eventDto,
  secondPhaseDto,
} from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const defaults: EventFilters = { page: 1, pageSize: 20, includeArchived: false }

async function renderPage(
  filters: EventFilters = defaults,
  permissions: EventPermission[] = [],
  view: EventsView = 'grid',
) {
  const onFiltersChange = vi.fn()
  const onViewChange = vi.fn()
  const onEventCreated = vi.fn()
  await renderWithRouter(
    <EventsListPage
      filters={filters}
      onFiltersChange={onFiltersChange}
      view={view}
      onViewChange={onViewChange}
      onEventCreated={onEventCreated}
    />,
    { permissions },
  )
  return { onFiltersChange, onViewChange, onEventCreated }
}

function answerList(page: object, status = 200) {
  server.use(
    http.get(`${apiUrl}/v1/staff/event/list`, () =>
      HttpResponse.json(page, { status, headers: corsHeaders }),
    ),
  )
}

function expectVisualSkeletonsHidden(container: HTMLElement) {
  const skeletons = container.querySelectorAll('[data-slot="skeleton"]')
  expect(skeletons.length).toBeGreaterThan(0)
  expect(
    container.querySelectorAll('[data-slot="skeleton"][aria-hidden="true"]'),
  ).toHaveLength(skeletons.length)
}

describe('Events list loading skeletons', () => {
  it('announces the full-page loading state once', () => {
    const { container } = render(<EventsListSkeleton />)

    const announcements = screen.getAllByRole('status')
    expect(announcements).toHaveLength(1)
    expect(announcements[0]).toHaveTextContent('Loading events')
    expectVisualSkeletonsHidden(container)
  })

  it('announces the results loading state once', () => {
    const { container } = render(<EventsResultsSkeleton view="grid" />)

    const announcements = screen.getAllByRole('status')
    expect(announcements).toHaveLength(1)
    expect(announcements[0]).toHaveTextContent('Loading events')
    expectVisualSkeletonsHidden(container)
  })
})

describe('EventsListPage', () => {
  it('lists the events', async () => {
    await renderPage()

    expect(
      screen.getByRole('heading', { level: 1, name: 'Events' }),
    ).toBeVisible()
    expect(await screen.findByText('Hackathon')).toBeVisible()
    expect(screen.getByText('Page 1 of 1 · 1 event')).toBeVisible()
  })

  it('says there are no events yet when the club has none', async () => {
    answerList({ data: [], total: 0, page: 1, pageSize: 20 })
    await renderPage()

    expect(await screen.findByText('No events yet')).toBeVisible()
    expect(
      screen.queryByRole('button', { name: 'Clear filters' }),
    ).not.toBeInTheDocument()
  })

  it('offers to clear the filters when nothing matches them', async () => {
    answerList({ data: [], total: 0, page: 1, pageSize: 20 })
    const { onFiltersChange } = await renderPage({ ...defaults, search: 'zzz' })

    expect(
      await screen.findByText('No events match these filters'),
    ).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(onFiltersChange).toHaveBeenCalledWith(defaults)
  })

  it('explains a failed load and retries it', async () => {
    answerList({ message: 'Unavailable' }, 503)
    await renderPage()

    expect(
      await screen.findByText('The events could not be loaded'),
    ).toBeVisible()
    expect(screen.getByText('Something went wrong. Try again.')).toBeVisible()

    server.resetHandlers()
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('Hackathon')).toBeVisible()
  })

  it('offers the first page when the page is past the end', async () => {
    answerList({ data: [], total: 3, page: 5, pageSize: 20 })
    const { onFiltersChange } = await renderPage({ ...defaults, page: 5 })

    expect(await screen.findByText('There is no page 5')).toBeVisible()
    await userEvent.click(
      screen.getByRole('button', { name: 'Go to the first page' }),
    )
    expect(onFiltersChange).toHaveBeenCalledWith({ ...defaults, page: 1 })
  })

  it('keeps the list when the phases fail to load, and retries them', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/event-phase/list`, () =>
        HttpResponse.json(
          { statusCode: 500, message: 'Down' },
          { status: 500, headers: corsHeaders },
        ),
      ),
    )
    answerList({
      data: [{ ...eventDto, phaseId: secondPhaseDto.id }],
      total: 1,
      page: 1,
      pageSize: 20,
    })
    await renderPage()

    expect(await screen.findByText('Hackathon')).toBeVisible()
    expect(
      await screen.findByText('The phases could not be loaded'),
    ).toBeVisible()
    expect(screen.getByText('Not available')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeVisible()
  })

  it('searches from page 1 when the search is submitted', async () => {
    const { onFiltersChange } = await renderPage({ ...defaults, page: 3 })
    await screen.findByText('Hackathon')

    await userEvent.type(screen.getByLabelText('Search'), 'hack{Enter}')

    expect(onFiltersChange).toHaveBeenCalledWith({
      ...defaults,
      search: 'hack',
      page: 1,
    })
  })

  it('filters by the chosen phase', async () => {
    const { onFiltersChange } = await renderPage()
    await screen.findByText('Hackathon')

    await userEvent.click(screen.getByRole('combobox', { name: 'Phase' }))
    await userEvent.click(
      await screen.findByRole('option', { name: secondPhaseDto.name }),
    )

    expect(onFiltersChange).toHaveBeenCalledWith({
      ...defaults,
      phaseId: secondPhaseDto.id,
      page: 1,
    })
  })

  it('pages through the results', async () => {
    answerList({
      data: [eventDto],
      total: 45,
      page: 1,
      pageSize: 20,
    })
    const { onFiltersChange } = await renderPage()

    expect(await screen.findByText('Page 1 of 3 · 45 events')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))

    expect(onFiltersChange).toHaveBeenCalledWith({ ...defaults, page: 2 })
  })

  it('offers "New event" only to members who can create events', async () => {
    await renderPage(defaults, ['events.checkin'])
    await screen.findByText('Hackathon')

    expect(
      screen.queryByRole('button', { name: 'New event' }),
    ).not.toBeInTheDocument()
  })

  it('offers "New event" when the club has no events yet', async () => {
    answerList({ data: [], total: 0, page: 1, pageSize: 20 })
    await renderPage(defaults, ['events.create'])

    expect(await screen.findByText('No events yet')).toBeVisible()
    expect(screen.getAllByRole('button', { name: 'New event' })).toHaveLength(2)
  })

  it('creates an event from the dialog, then asks to open it', async () => {
    const { onEventCreated } = await renderPage(defaults, ['events.create'])
    await screen.findByText('Hackathon')

    await userEvent.click(screen.getByRole('button', { name: 'New event' }))
    await userEvent.type(screen.getByLabelText('Name'), 'Robotics day')
    await userEvent.type(screen.getByLabelText('Location'), 'Amphi A')
    await userEvent.type(screen.getByLabelText('Starts'), '2026-12-05T10:00')
    await userEvent.type(screen.getByLabelText('Ends'), '2026-12-05T17:00')
    await userEvent.click(screen.getByRole('button', { name: 'Create event' }))

    await waitFor(() =>
      expect(onEventCreated).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Robotics day' }),
      ),
    )
  })

  it('shows the events as cards by default', async () => {
    await renderPage()

    const grid = await screen.findByRole('list', { name: 'Events' })
    expect(within(grid).getAllByRole('listitem')).toHaveLength(1)
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Grid' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('shows the events as a table in the table view', async () => {
    await renderPage(defaults, [], 'table')

    expect(await screen.findByRole('table')).toBeVisible()
    expect(
      screen.queryByRole('list', { name: 'Events' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Table' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('asks for the other view without touching the filters', async () => {
    const { onViewChange, onFiltersChange } = await renderPage()
    await screen.findByText('Hackathon')

    await userEvent.click(screen.getByRole('button', { name: 'Table' }))

    expect(onViewChange).toHaveBeenCalledWith('table')
    expect(onFiltersChange).not.toHaveBeenCalled()
  })

  it('hides the view switch when there are no events to show', async () => {
    answerList({ data: [], total: 0, page: 1, pageSize: 20 })
    await renderPage()

    expect(await screen.findByText('No events yet')).toBeVisible()
    expect(
      screen.queryByRole('group', { name: 'Events view' }),
    ).not.toBeInTheDocument()
  })

  it('names the view switch', async () => {
    await renderPage()
    await screen.findByText('Hackathon')

    expect(screen.getByRole('group', { name: 'Events view' })).toBeVisible()
  })
})
