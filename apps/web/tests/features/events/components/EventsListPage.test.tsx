import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import type { EventPermission } from '@hr-event/contracts'
import { describe, expect, it, vi } from 'vitest'
import { EventsListPage } from '@/features/events'
import type { EventFilters } from '@/features/events'
import { AccessProvider } from '@/shared/components/common/AccessProvider'
import {
  apiUrl,
  corsHeaders,
  eventDto,
  secondPhaseDto,
} from '../../../mocks/handlers'
import { server } from '../../../mocks/server'

const defaults: EventFilters = { page: 1, pageSize: 20, includeArchived: false }

function renderPage(
  filters: EventFilters = defaults,
  permissions: EventPermission[] = [],
) {
  const onFiltersChange = vi.fn()
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <AccessProvider permissions={permissions}>
        <EventsListPage filters={filters} onFiltersChange={onFiltersChange} />
      </AccessProvider>
    </QueryClientProvider>,
  )
  return { onFiltersChange }
}

function answerList(page: object, status = 200) {
  server.use(
    http.get(`${apiUrl}/v1/staff/event/list`, () =>
      HttpResponse.json(page, { status, headers: corsHeaders }),
    ),
  )
}

describe('EventsListPage', () => {
  it('lists the events', async () => {
    renderPage()

    expect(
      screen.getByRole('heading', { level: 1, name: 'Events' }),
    ).toBeVisible()
    expect(await screen.findByText('Hackathon')).toBeVisible()
    expect(screen.getByText('Page 1 of 1 · 1 event')).toBeVisible()
  })

  it('says there are no events yet when the club has none', async () => {
    answerList({ data: [], total: 0, page: 1, pageSize: 20 })
    renderPage()

    expect(await screen.findByText('No events yet')).toBeVisible()
    expect(
      screen.queryByRole('button', { name: 'Clear filters' }),
    ).not.toBeInTheDocument()
  })

  it('offers to clear the filters when nothing matches them', async () => {
    answerList({ data: [], total: 0, page: 1, pageSize: 20 })
    const { onFiltersChange } = renderPage({ ...defaults, search: 'zzz' })

    expect(
      await screen.findByText('No events match these filters'),
    ).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(onFiltersChange).toHaveBeenCalledWith(defaults)
  })

  it('explains a failed load and retries it', async () => {
    answerList({ message: 'Unavailable' }, 503)
    renderPage()

    expect(
      await screen.findByText('The events could not be loaded'),
    ).toBeVisible()
    expect(screen.getByText('Something went wrong. Try again.')).toBeVisible()

    server.resetHandlers()
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('Hackathon')).toBeVisible()
  })

  it('searches from page 1 when the search is submitted', async () => {
    const { onFiltersChange } = renderPage({ ...defaults, page: 3 })
    await screen.findByText('Hackathon')

    await userEvent.type(screen.getByLabelText('Search'), 'hack{Enter}')

    expect(onFiltersChange).toHaveBeenCalledWith({
      ...defaults,
      search: 'hack',
      page: 1,
    })
  })

  it('filters by the chosen phase', async () => {
    const { onFiltersChange } = renderPage()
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
    const { onFiltersChange } = renderPage()

    expect(await screen.findByText('Page 1 of 3 · 45 events')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))

    expect(onFiltersChange).toHaveBeenCalledWith({ ...defaults, page: 2 })
  })

  it('offers "New event" only to members who can create events', async () => {
    renderPage(defaults, ['events.checkin'])
    await screen.findByText('Hackathon')

    expect(
      screen.queryByRole('button', { name: 'New event' }),
    ).not.toBeInTheDocument()
  })

  it('creates an event from the dialog and confirms it', async () => {
    renderPage(defaults, ['events.create'])
    await screen.findByText('Hackathon')

    await userEvent.click(screen.getByRole('button', { name: 'New event' }))
    await userEvent.type(screen.getByLabelText('Name'), 'Robotics day')
    await userEvent.type(screen.getByLabelText('Location'), 'Amphi A')
    await userEvent.type(screen.getByLabelText('Starts'), '2026-12-05T10:00')
    await userEvent.type(screen.getByLabelText('Ends'), '2026-12-05T17:00')
    await userEvent.click(screen.getByRole('button', { name: 'Create event' }))

    expect(await screen.findByText('“Robotics day” was created')).toBeVisible()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
