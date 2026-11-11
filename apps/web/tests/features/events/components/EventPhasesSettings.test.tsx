import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import type {
  CreateEventPhaseDto,
  EventPermission,
  ReorderEventPhasesDto,
  UpdateEventPhaseDto,
} from '@hr-event/contracts'
import { describe, expect, it } from 'vitest'
import { EventPhasesSettings, EventPhasesSkeleton } from '@/features/events'
import { AccessProvider } from '@/shared/components/common/AccessProvider'
import McSonner from '@/shared/components/ui/mc-sonner'
import {
  apiUrl,
  corsHeaders,
  phaseDto,
  secondPhaseDto,
} from '../../../mocks/handlers'
import { server } from '../../../mocks/server'

async function renderSettings(
  permissions: EventPermission[] = ['events.create'],
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <AccessProvider permissions={permissions}>
        <EventPhasesSettings />
        <McSonner />
      </AccessProvider>
    </QueryClientProvider>,
  )
  await screen.findByText(phaseDto.name)
}

// Records the body of the next reorder request.
function captureReorder() {
  const sent: ReorderEventPhasesDto[] = []
  server.use(
    http.put<never, ReorderEventPhasesDto>(
      `${apiUrl}/v1/staff/event-phase/reorder`,
      async ({ request }) => {
        const body = await request.json()
        sent.push(body)
        return HttpResponse.json(
          {
            data: body.phases.map((id, index) => ({
              id,
              name: id === phaseDto.id ? phaseDto.name : secondPhaseDto.name,
              position: index + 1,
            })),
          },
          { headers: corsHeaders },
        )
      },
    ),
  )
  return sent
}

const refuse = (statusCode: number, status = 409) =>
  HttpResponse.json(
    { statusCode, message: 'Refused' },
    { status, headers: corsHeaders },
  )

describe('EventPhasesSettings', () => {
  it('announces settings loading once and hides its row skeletons', () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/event-phase/list`, async () => {
        await delay('infinite')
        return HttpResponse.json({ data: [] }, { headers: corsHeaders })
      }),
    )
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    const { container } = render(
      <QueryClientProvider client={queryClient}>
        <AccessProvider permissions={['events.create']}>
          <EventPhasesSettings />
        </AccessProvider>
      </QueryClientProvider>,
    )

    const announcements = screen.getAllByRole('status')
    expect(announcements).toHaveLength(1)
    expect(announcements[0]).toHaveTextContent('Loading the phases')
    const skeletons = container.querySelectorAll('[data-slot="skeleton"]')
    expect(skeletons).toHaveLength(4)
    expect(
      container.querySelectorAll('[data-slot="skeleton"][aria-hidden="true"]'),
    ).toHaveLength(skeletons.length)
  })

  it('announces route loading once and hides its heading and row skeletons', () => {
    const { container } = render(<EventPhasesSkeleton />)

    const announcements = screen.getAllByRole('status')
    expect(announcements).toHaveLength(1)
    expect(announcements[0]).toHaveTextContent('Loading the phases')
    const skeletons = container.querySelectorAll('[data-slot="skeleton"]')
    expect(skeletons).toHaveLength(5)
    expect(
      container.querySelectorAll('[data-slot="skeleton"][aria-hidden="true"]'),
    ).toHaveLength(skeletons.length)
  })

  it('lists the phases in order', async () => {
    await renderSettings()

    const items = within(screen.getByRole('list')).getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual([
      expect.stringContaining(phaseDto.name),
      expect.stringContaining(secondPhaseDto.name),
    ])
  })

  it('shows the list read-only without events.create', async () => {
    await renderSettings(['events.review'])

    expect(screen.getByText(secondPhaseDto.name)).toBeVisible()
    expect(screen.queryByLabelText('New phase')).not.toBeInTheDocument()
    expect(screen.queryAllByRole('button')).toEqual([])
  })

  it('adds a phase, empties the field and says so', async () => {
    let body: CreateEventPhaseDto | undefined
    server.use(
      http.post<never, CreateEventPhaseDto>(
        `${apiUrl}/v1/staff/event-phase/create`,
        async ({ request }) => {
          body = await request.json()
          return HttpResponse.json(
            { data: { id: crypto.randomUUID(), name: body.name, position: 3 } },
            { status: 201, headers: corsHeaders },
          )
        },
      ),
    )
    await renderSettings()

    await userEvent.type(screen.getByLabelText('New phase'), '  Sponsors ')
    await userEvent.click(screen.getByRole('button', { name: 'Add' }))

    await waitFor(() => expect(body).toEqual({ name: 'Sponsors' }))
    await waitFor(() =>
      expect(screen.getByLabelText('New phase')).toHaveValue(''),
    )
    expect(await screen.findByText('“Sponsors” added.')).toBeVisible()
  })

  it('refuses an empty name, and a name the list already has', async () => {
    server.use(
      http.post(`${apiUrl}/v1/staff/event-phase/create`, () => refuse(51004)),
    )
    await renderSettings()

    await userEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(screen.getByText('Enter a name.')).toBeVisible()

    await userEvent.type(screen.getByLabelText('New phase'), phaseDto.name)
    await userEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(
      await screen.findByText('A phase with this name already exists.'),
    ).toBeVisible()
  })

  it('moves a phase with the keyboard buttons, keeps focus and announces it', async () => {
    const sent = captureReorder()
    await renderSettings()

    expect(
      screen.getByRole('button', { name: `Move ${phaseDto.name} up` }),
    ).toBeDisabled()
    await userEvent.click(
      screen.getByRole('button', { name: `Move ${phaseDto.name} down` }),
    )

    await waitFor(() =>
      expect(sent).toEqual([{ phases: [secondPhaseDto.id, phaseDto.id] }]),
    )
    expect(
      await screen.findByText(`“${phaseDto.name}” moved to position 2 of 2.`),
    ).toBeVisible()
    // Now last, its Move down is disabled, so focus stays on the row through Move up.
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: `Move ${phaseDto.name} up` }),
      ).toHaveFocus(),
    )
  })

  it('moves a phase by dragging it onto another row', async () => {
    const sent = captureReorder()
    await renderSettings()
    const row = (name: string) => {
      const draggable = screen.getByText(name).closest('[draggable]')
      if (!draggable) {
        throw new Error(`no draggable row for ${name}`)
      }
      return draggable
    }
    const dataTransfer = { setData: () => undefined, effectAllowed: 'none' }

    fireEvent.dragStart(row(secondPhaseDto.name), { dataTransfer })
    fireEvent.dragOver(row(phaseDto.name), { dataTransfer })
    fireEvent.drop(row(phaseDto.name), { dataTransfer })

    await waitFor(() =>
      expect(sent).toEqual([{ phases: [secondPhaseDto.id, phaseDto.id] }]),
    )
  })

  it('says when the order could not be saved', async () => {
    server.use(
      http.put(`${apiUrl}/v1/staff/event-phase/reorder`, () => refuse(51006)),
    )
    await renderSettings()

    await userEvent.click(
      screen.getByRole('button', { name: `Move ${phaseDto.name} down` }),
    )

    expect(await screen.findByText('The order was not saved')).toBeVisible()
    expect(
      screen.getByText(
        'The phase list changed meanwhile. Reload it, then try again.',
      ),
    ).toBeVisible()
    // No success message next to the failure.
    expect(screen.queryByText(/moved to position/)).not.toBeInTheDocument()
  })

  it('renames a phase in place', async () => {
    let body: UpdateEventPhaseDto | undefined
    server.use(
      http.put<{ id: string }, UpdateEventPhaseDto>(
        `${apiUrl}/v1/staff/event-phase/update/:id`,
        async ({ request, params }) => {
          body = await request.json()
          return HttpResponse.json(
            { data: { ...phaseDto, ...body, id: params.id } },
            { headers: corsHeaders },
          )
        },
      ),
    )
    await renderSettings()

    await userEvent.click(
      screen.getByRole('button', { name: `Rename ${phaseDto.name}` }),
    )
    const field = screen.getByLabelText(`New name for ${phaseDto.name}`)
    expect(field).toHaveFocus()
    await userEvent.clear(field)
    await userEvent.type(field, 'Ideation')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(body).toEqual({ name: 'Ideation' }))
    await waitFor(() =>
      expect(
        screen.queryByLabelText(`New name for ${phaseDto.name}`),
      ).not.toBeInTheDocument(),
    )
    expect(await screen.findByText('Renamed to “Ideation”.')).toBeVisible()
    // The mock list still answers the old name, so the row keeps it.
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: `Rename ${phaseDto.name}` }),
      ).toHaveFocus(),
    )
  })

  it('gives focus back to Rename when the rename is cancelled with Escape', async () => {
    await renderSettings()

    await userEvent.click(
      screen.getByRole('button', { name: `Rename ${phaseDto.name}` }),
    )
    await userEvent.keyboard('{Escape}')

    expect(
      screen.getByRole('button', { name: `Rename ${phaseDto.name}` }),
    ).toHaveFocus()
  })

  it('deletes a phase after confirmation, or explains why it cannot', async () => {
    server.use(
      http.delete(`${apiUrl}/v1/staff/event-phase/delete/:id`, () =>
        refuse(51005),
      ),
    )
    await renderSettings()

    await userEvent.click(
      screen.getByRole('button', { name: `Delete ${phaseDto.name}` }),
    )
    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText(`Delete “${phaseDto.name}”?`)).toBeVisible()
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Delete' }),
    )

    expect(
      await within(dialog).findByText(
        'This phase is used by an event, so it cannot be deleted.',
      ),
    ).toBeVisible()
  })

  it('deletes a phase after confirmation, says so and moves focus to the New phase field', async () => {
    await renderSettings()

    await userEvent.click(
      screen.getByRole('button', { name: `Delete ${phaseDto.name}` }),
    )
    const dialog = await screen.findByRole('alertdialog')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Delete' }),
    )

    expect(await screen.findByText(`“${phaseDto.name}” deleted.`)).toBeVisible()
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    // The deleted row took its Delete button with it.
    await waitFor(() =>
      expect(screen.getByLabelText('New phase')).toHaveFocus(),
    )
  })

  it('offers to add the first phase when the list is empty', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/event-phase/list`, () =>
        HttpResponse.json({ data: [] }, { headers: corsHeaders }),
      ),
    )
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    render(
      <QueryClientProvider client={queryClient}>
        <AccessProvider permissions={['events.create']}>
          <EventPhasesSettings />
        </AccessProvider>
      </QueryClientProvider>,
    )

    expect(await screen.findByText('No phases yet')).toBeVisible()
    expect(screen.getByLabelText('New phase')).toBeEnabled()
  })
})
