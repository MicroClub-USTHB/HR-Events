import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import type { EventPermission, UpdateEventDto } from '@hr-event/contracts'
import { describe, expect, it, vi } from 'vitest'
import { EventDetailPage, EventDetailSkeleton } from '@/features/events'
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

  it('falls back to the overview when the route supplies no screen for the section', async () => {
    await renderWithRouter(
      <EventDetailPage
        eventId={eventDto.id}
        tab="teams"
        onTabChange={vi.fn()}
      />,
      { permissions: ['events.create'] },
    )

    await screen.findByRole('heading', { level: 1, name: 'Hackathon' })
    expect(screen.getByRole('heading', { name: 'Details' })).toBeVisible()
  })

  it('shows the open section with the event it receives (the sidebar lists the sections)', async () => {
    await renderWithRouter(
      <EventDetailPage
        eventId={eventDto.id}
        tab="teams"
        onTabChange={vi.fn()}
        panels={{ teams: { render: (event) => <p>Teams of {event.name}</p> } }}
      />,
      { permissions: ['events.create'] },
    )

    expect(await screen.findByText('Teams of Hackathon')).toBeVisible()
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Details' }),
    ).not.toBeInTheDocument()
  })

  it.each([
    [['events.create'], true],
    [['events.review'], true],
    [['events.responses.read'], true],
    // Sending emails alone does not open the people of an event: the page falls back to the overview.
    [['events.email.send'], false],
  ] satisfies [EventPermission[], boolean][])(
    'with %j opens the People section: %j',
    async (permissions, opens) => {
      await renderWithRouter(
        <EventDetailPage
          eventId={eventDto.id}
          tab="people"
          onTabChange={vi.fn()}
          panels={{ people: { render: () => <p>People screen</p> } }}
        />,
        { permissions },
      )

      // An open section titles the page with its name; a refused one falls back to the event's overview.
      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: opens ? 'People' : 'Hackathon',
        }),
      ).toBeVisible()
      expect(screen.queryByText('People screen') !== null).toBe(opens)
    },
  )

  it('shows the summary the route supplies at the top of the overview', async () => {
    await renderWithRouter(
      <EventDetailPage
        eventId={eventDto.id}
        tab="overview"
        onTabChange={vi.fn()}
        summary={(event) => <p>Headcount of {event.name}</p>}
      />,
      { permissions: ['events.create'] },
    )

    expect(await screen.findByText('Headcount of Hackathon')).toBeVisible()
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

    await userEvent.click(
      await screen.findByRole('button', { name: 'Teams of Hackathon' }),
    )
    expect(onTabChange).toHaveBeenCalledWith('teams')
  })

  it('shows the event and its overview', async () => {
    answerEvent({ ...eventDto, description: '24h hackathon' })
    await renderPage()

    expect(screen.getByText('Active')).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Details' })).toBeVisible()
    expect(screen.getAllByText(/USTHB/).length).toBeGreaterThan(0)
    expect(screen.getByText('24h hackathon')).toBeVisible()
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
    expect(screen.getAllByText(/Not available/).length).toBeGreaterThan(0)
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
