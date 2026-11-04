import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import type { UpdateEventDto } from '@hr-event/contracts'
import { describe, expect, it, vi } from 'vitest'
import { EventFormDialog } from '@/features/events/components/EventFormDialog'
import type { EventPhase, HrEvent } from '@/features/events'
import {
  apiUrl,
  corsHeaders,
  eventDto,
  phaseDto,
} from '../../../mocks/handlers'
import { server } from '../../../mocks/server'

const phases: EventPhase[] = [phaseDto]

// The fixture's event, as the UI holds it (Hackathon, 10:00 to 19:00 Algiers time).
const hackathon: HrEvent = {
  ...eventDto,
  startsAt: new Date(eventDto.startsAt),
  endsAt: new Date(eventDto.endsAt),
  archived: false,
}

function renderDialog(
  event?: HrEvent,
  // null stands for "not loaded": undefined would take the default.
  phaseList: EventPhase[] | null = phases,
) {
  const onOpenChange = vi.fn()
  const onSaved = vi.fn()
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <EventFormDialog
        open
        onOpenChange={onOpenChange}
        phases={phaseList ?? undefined}
        event={event}
        onSaved={onSaved}
      />
    </QueryClientProvider>,
  )
  return { onOpenChange, onSaved }
}

async function fillNewEvent() {
  await userEvent.type(screen.getByLabelText('Name'), 'Robotics day')
  await userEvent.type(screen.getByLabelText('Location'), 'Amphi A')
  await userEvent.type(screen.getByLabelText('Starts'), '2026-12-05T10:00')
  await userEvent.type(screen.getByLabelText('Ends'), '2026-12-05T17:00')
}

describe('EventFormDialog', () => {
  it('names each missing field instead of calling the API', async () => {
    const { onSaved } = renderDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Create event' }))

    expect(screen.getByText('Enter a name.')).toBeVisible()
    expect(screen.getByText('Enter a location.')).toBeVisible()
    expect(screen.getByText('Choose when the event starts.')).toBeVisible()
    expect(screen.getByText('Choose when the event ends.')).toBeVisible()
    expect(onSaved).not.toHaveBeenCalled()
  })

  it('refuses an end before the start', async () => {
    renderDialog()
    await fillNewEvent()
    await userEvent.clear(screen.getByLabelText('Ends'))
    await userEvent.type(screen.getByLabelText('Ends'), '2026-12-05T09:00')

    await userEvent.click(screen.getByRole('button', { name: 'Create event' }))

    expect(screen.getByText('The end must be after the start.')).toBeVisible()
  })

  it('creates the event, reading the times as Algiers time', async () => {
    const { onSaved, onOpenChange } = renderDialog()
    await fillNewEvent()

    await userEvent.click(screen.getByRole('button', { name: 'Create event' }))

    await waitFor(() => expect(onSaved).toHaveBeenCalled())
    const saved = onSaved.mock.calls[0]?.[0] as HrEvent
    expect(saved.name).toBe('Robotics day')
    expect(saved.startsAt.toISOString()).toBe('2026-12-05T09:00:00.000Z')
    expect(saved.phaseId).toBeNull()
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('shows the API refusal and keeps the dialog open', async () => {
    server.use(
      http.post(`${apiUrl}/v1/staff/event/create`, () =>
        HttpResponse.json(
          { statusCode: 51001, message: 'Invalid range' },
          { status: 422, headers: corsHeaders },
        ),
      ),
    )
    const { onSaved } = renderDialog()
    await fillNewEvent()

    await userEvent.click(screen.getByRole('button', { name: 'Create event' }))

    expect(await screen.findByText('The event was not created')).toBeVisible()
    expect(
      screen.getAllByText('The end must be after the start.').length,
    ).toBeGreaterThan(0)
    expect(onSaved).not.toHaveBeenCalled()
  })

  it('shows a refused phase under the Phase field', async () => {
    server.use(
      http.post(`${apiUrl}/v1/staff/event/create`, () =>
        HttpResponse.json(
          { statusCode: 51003, message: 'Phase not found' },
          { status: 404, headers: corsHeaders },
        ),
      ),
    )
    renderDialog()
    await fillNewEvent()

    await userEvent.click(screen.getByRole('button', { name: 'Create event' }))

    const phase = await screen.findByRole('combobox', { name: 'Phase' })
    await waitFor(() => expect(phase).toHaveAttribute('aria-invalid', 'true'))
    expect(phase).toHaveAccessibleDescription('This phase no longer exists.')
  })

  it('keeps the phase as it is while the phase list is not loaded', async () => {
    renderDialog(hackathon, null)

    // Base UI marks a disabled trigger with data-disabled and takes it out of the tab order.
    // Base UI marks a disabled trigger with data-disabled.
    expect(screen.getByRole('combobox', { name: 'Phase' })).toHaveAttribute(
      'data-disabled',
    )
    expect(
      screen.getByText(
        'The phase list is not loaded, so the phase stays as it is.',
      ),
    ).toBeVisible()
  })

  it('starts an edit from the event and sends only what changed', async () => {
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
    const { onSaved } = renderDialog(hackathon)

    expect(screen.getByLabelText('Name')).toHaveValue('Hackathon')
    expect(screen.getByLabelText('Starts')).toHaveValue('2026-11-01T10:00')
    // The dialog moves focus to its first field once open; typing before that would land there.
    await waitFor(() => expect(screen.getByLabelText('Name')).toHaveFocus())
    await userEvent.clear(screen.getByLabelText('Location'))
    await userEvent.type(screen.getByLabelText('Location'), 'Amphi B')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(onSaved).toHaveBeenCalled())
    expect(body).toEqual({ location: 'Amphi B' })
  })

  it('closes an unchanged edit without calling the API', async () => {
    const { onSaved } = renderDialog(hackathon)

    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(onSaved).toHaveBeenCalledWith(hackathon)
  })
})
