import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import type { EventPermission, UpdateEventDto } from '@hr-event/contracts'
import { describe, expect, it, vi } from 'vitest'
import {
  EVENT_TABS,
  EventDetailPage,
  EventDetailSkeleton,
} from '@/features/events'
import {
  apiUrl,
  corsHeaders,
  eventDto,
  phaseDto,
  secondPhaseDto,
} from '../../../mocks/handlers'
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

  it('announces phase loading once and hides the phase placeholder', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/event-phase/list`, async () => {
        await delay('infinite')
        return HttpResponse.json({ data: [] }, { headers: corsHeaders })
      }),
    )
    await renderWithRouter(
      <EventDetailPage
        eventId={eventDto.id}
        tab="overview"
        onTabChange={vi.fn()}
      />,
      { permissions: ['events.create'] },
    )

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Hackathon' }),
    ).toBeVisible()
    const announcements = screen.getAllByRole('status')
    expect(announcements).toHaveLength(1)
    expect(announcements[0]).toHaveTextContent('Loading the phases')
    const skeletons = document.querySelectorAll('[data-slot="skeleton"]')
    expect(skeletons).toHaveLength(1)
    expect(
      document.querySelectorAll('[data-slot="skeleton"][aria-hidden="true"]'),
    ).toHaveLength(skeletons.length)
  })

  it('shows only the tabs whose screen the route supplies', async () => {
    await renderPage()

    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'Overview',
    ])
  })

  it('shows a supplied tab with the event it receives', async () => {
    const onTabChange = vi.fn()
    await renderWithRouter(
      <EventDetailPage
        eventId={eventDto.id}
        tab="teams"
        onTabChange={onTabChange}
        panels={{
          teams: {
            render: (event) => <p>Teams of {event.name}</p>,
            badge: () => <span>7</span>,
          },
        }}
      />,
      { permissions: ['events.create'] },
    )

    expect(await screen.findByText('Teams of Hackathon')).toBeVisible()
    expect(screen.getByRole('tab', { name: 'Teams 7' })).toBeVisible()
    await userEvent.click(screen.getByRole('tab', { name: 'Overview' }))
    expect(onTabChange).toHaveBeenCalledWith('overview')
  })

  it.each([
    [['events.create'], ['Overview', 'People', 'Teams']],
    [['events.review'], ['Overview', 'People', 'Teams']],
    [['events.responses.read'], ['Overview', 'People', 'Teams']],
    // Sending emails alone does not open the people of an event.
    [['events.email.send'], ['Overview', 'Teams']],
  ] satisfies [EventPermission[], string[]][])(
    'with %j shows the tabs %j',
    async (permissions, tabs) => {
      await renderWithRouter(
        <EventDetailPage
          eventId={eventDto.id}
          tab="overview"
          onTabChange={vi.fn()}
          panels={{
            people: { render: () => <p>People</p> },
            teams: { render: () => <p>Teams</p> },
          }}
        />,
        { permissions },
      )

      await screen.findByRole('heading', { level: 1, name: 'Hackathon' })
      expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(
        tabs,
      )
    },
  )

  it('lists every tab once, in order, when the route supplies them all', async () => {
    await renderWithRouter(
      <EventDetailPage
        eventId={eventDto.id}
        tab="overview"
        onTabChange={vi.fn()}
        panels={Object.fromEntries(
          EVENT_TABS.filter((tab) => tab !== 'overview').map((tab) => [
            tab,
            { render: () => <p>{tab}</p> },
          ]),
        )}
      />,
      { permissions: ['events.create'] },
    )

    await screen.findByRole('heading', { level: 1, name: 'Hackathon' })
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'Overview',
      'People',
      'Teams',
      'Review',
      'Workflows',
      'Forms',
      'Emails',
      'Discord',
    ])
  })

  it("adds a tab's overview section, which can open that tab", async () => {
    const onTabChange = vi.fn()
    await renderWithRouter(
      <EventDetailPage
        eventId={eventDto.id}
        tab="overview"
        onTabChange={onTabChange}
        panels={{
          teams: {
            render: () => null,
            overview: (event, openTab) => (
              <button type="button" onClick={openTab}>
                Teams of {event.name}
              </button>
            ),
          },
        }}
      />,
      { permissions: ['events.create'] },
    )

    const overview = await screen.findByRole('tabpanel')
    await userEvent.click(
      within(overview).getByRole('button', { name: 'Teams of Hackathon' }),
    )
    expect(onTabChange).toHaveBeenCalledWith('teams')
  })

  it('shows the event and its overview', async () => {
    answerEvent({ ...eventDto, description: '24h hackathon' })
    await renderPage()

    expect(screen.getByText('Active')).toBeVisible()
    expect(screen.getByRole('tab', { name: 'Overview' })).toBeVisible()
    const overview = screen.getByRole('tabpanel')
    expect(within(overview).getByText('USTHB')).toBeVisible()
    expect(within(overview).getByText('24h hackathon')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Events' })).toHaveAttribute(
      'href',
      '/dashboard/events',
    )
  })

  it('sets the phase from the select', async () => {
    let body: UpdateEventDto | undefined
    server.use(
      http.put(`${apiUrl}/v1/staff/event/update/:id`, async ({ request }) => {
        body = (await request.json()) as UpdateEventDto
        return HttpResponse.json(
          { data: { ...eventDto, ...body } },
          { headers: corsHeaders },
        )
      }),
    )
    await renderPage()

    await userEvent.click(screen.getByRole('combobox', { name: 'Phase' }))
    await userEvent.click(
      await screen.findByRole('option', { name: secondPhaseDto.name }),
    )

    expect(
      await screen.findByText(`The phase is now “${secondPhaseDto.name}”.`),
    ).toBeVisible()
    expect(body).toEqual({ phaseId: secondPhaseDto.id })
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

  it('explains phases that failed to load and retries them', async () => {
    let calls = 0
    server.use(
      http.get(`${apiUrl}/v1/staff/event-phase/list`, () => {
        calls += 1
        return calls === 1
          ? HttpResponse.json(
              { statusCode: 500, message: 'Down' },
              { status: 500, headers: corsHeaders },
            )
          : HttpResponse.json(
              { data: [phaseDto, secondPhaseDto] },
              { headers: corsHeaders },
            )
      }),
    )
    answerEvent({ ...eventDto, phaseId: phaseDto.id })
    await renderPage()

    expect(
      await screen.findByText('The phases could not be loaded'),
    ).toBeVisible()
    expect(
      within(screen.getByRole('tabpanel')).getByText('Not available'),
    ).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByRole('combobox', { name: 'Phase' })).toBeVisible()
  })

  it('is read-only for a member who cannot create events', async () => {
    answerEvent({ ...eventDto, phaseId: phaseDto.id })
    await renderPage(['events.review'])

    expect(
      screen.queryByRole('button', { name: 'Edit' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Archive' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('combobox', { name: 'Phase' }),
    ).not.toBeInTheDocument()
    expect(screen.getAllByText(phaseDto.name).length).toBeGreaterThan(0)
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
