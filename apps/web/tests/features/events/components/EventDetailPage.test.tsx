import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import type { EventPermission, UpdateEventDto } from '@hr-event/contracts'
import { describe, expect, it, vi } from 'vitest'
import { EventDetailPage } from '@/features/events'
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
