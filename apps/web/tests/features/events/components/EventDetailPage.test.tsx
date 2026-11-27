import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import type { EventPermission } from '@hr-event/contracts'
import { describe, expect, it, vi } from 'vitest'
import { EventDetailPage, EventDetailSkeleton } from '@/features/events'
import { apiUrl, corsHeaders, eventDto } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

function answerEvent(event: object) {
  server.use(
    http.get(`${apiUrl}/v1/staff/event/get/:id`, () =>
      HttpResponse.json({ data: event }, { headers: corsHeaders }),
    ),
  )
}

async function renderPage(permissions: EventPermission[] = ['events.create']) {
  const onTabChange = vi.fn()
  await renderWithRouter(
    <EventDetailPage
      eventId={eventDto.id}
      tab="overview"
      onTabChange={onTabChange}
    />,
    { permissions },
  )
  await screen.findByRole('heading', { level: 1, name: 'Hackathon' })
  return { onTabChange }
}

describe('EventDetailPage', () => {
  it('announces event loading once and hides its visual skeletons', () => {
    const { container } = render(<EventDetailSkeleton />)

    const announcements = screen.getAllByRole('status')
    expect(announcements).toHaveLength(1)
    expect(announcements[0]).toHaveTextContent('Loading the event')
    const skeletons = container.querySelectorAll('[data-slot="skeleton"]')
    expect(skeletons.length).toBeGreaterThan(0)
    expect(
      container.querySelectorAll('[data-slot="skeleton"][aria-hidden="true"]'),
    ).toHaveLength(skeletons.length)
  })

  it('shows the event and its overview', async () => {
    answerEvent({ ...eventDto, description: '24h hackathon' })
    await renderPage()

    expect(screen.getByText('Active')).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Details' })).toBeVisible()
    expect(screen.getAllByText(/USTHB/).length).toBeGreaterThan(0)
    expect(screen.getByText('24h hackathon')).toBeVisible()
  })

  it('shows no phase anywhere on the event page', async () => {
    await renderPage()

    expect(screen.queryByText('Phase')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('combobox', { name: 'Phase' }),
    ).not.toBeInTheDocument()
  })

  it('shows the banner the route gives, on the overview only', async () => {
    const onTabChange = vi.fn()
    await renderWithRouter(
      <EventDetailPage
        eventId={eventDto.id}
        tab="overview"
        onTabChange={onTabChange}
        banner={<p>Setup notice</p>}
      />,
      { permissions: ['events.create'] },
    )

    expect(await screen.findByText('Setup notice')).toBeVisible()
  })

  it('archives the event only after confirmation', async () => {
    await renderPage()

    await userEvent.click(screen.getByRole('button', { name: 'Archive' }))
    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText('Archive “Hackathon”?')).toBeVisible()
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Archive' }),
    )

    expect(await screen.findByText('The event is archived.')).toBeVisible()
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    // The Archive button is gone, so focus lands on the page heading.
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1 })).toHaveFocus(),
    )
  })

  it('is read-only for a member who cannot create events', async () => {
    await renderPage(['events.review'])

    expect(
      screen.queryByRole('button', { name: 'Edit' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Archive' }),
    ).not.toBeInTheDocument()
  })

  it('locks an archived event, even for HR', async () => {
    answerEvent({ ...eventDto, archivedAt: '2026-11-02T10:00:00.000Z' })
    await renderPage()

    expect(screen.getByText('This event is archived')).toBeVisible()
    expect(
      screen.queryByRole('button', { name: 'Edit' }),
    ).not.toBeInTheDocument()
  })

  it('opens the edit dialog filled with the event', async () => {
    await renderPage()

    await userEvent.click(screen.getByRole('button', { name: 'Edit' }))

    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByLabelText('Name')).toHaveValue('Hackathon')
  })
})
