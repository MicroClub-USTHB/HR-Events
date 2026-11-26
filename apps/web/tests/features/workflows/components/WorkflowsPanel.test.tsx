import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import type { EventPermission } from '@hr-event/contracts'
import { describe, expect, it } from 'vitest'
import { WorkflowsPanel } from '@/features/workflows'
import { apiUrl, corsHeaders, eventDto } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'
import {
  acceptedStage,
  answerOccupancy,
  answerWorkflows,
  defaultWorkflowDto,
  guestType,
  personTypes,
  workflowDto,
} from '../fixtures'

async function renderPanel({
  permissions = ['events.create'],
  eventArchived = false,
}: { permissions?: EventPermission[]; eventArchived?: boolean } = {}) {
  await renderWithRouter(
    <WorkflowsPanel
      eventId={eventDto.id}
      eventArchived={eventArchived}
      personTypes={personTypes}
      personTypesFailed={false}
    />,
    { permissions },
  )
}

const stageList = () =>
  screen.findByRole('list', { name: 'Stages of Participants' })

describe('WorkflowsPanel', () => {
  it('lists each workflow with its stages in order and the types without one', async () => {
    answerWorkflows()
    answerOccupancy()
    await renderPanel()

    const stages = await stageList()
    const items = within(stages).getAllByRole('listitem')
    expect(items).toHaveLength(4)
    ;['Registered', 'Screening', 'Accepted', 'Attended'].forEach((name, i) =>
      expect(items[i]).toHaveTextContent(name),
    )
    expect(screen.getByText(/^For participant · /)).toBeVisible()

    // Guest and jury have no workflow in this event: said, not an error.
    const missing = screen.getByRole('list', {
      name: 'Person types without a workflow',
    })
    expect(
      within(missing).getAllByText(/No workflow for this type yet/),
    ).toHaveLength(2)
  })

  it('shows the empty state when the event has no workflow', async () => {
    answerWorkflows({ event: [] })
    await renderPanel()

    expect(await screen.findByText('No workflows yet')).toBeVisible()
    expect(screen.getByRole('button', { name: 'New workflow' })).toBeVisible()
  })

  it('shows the empty state while the person types still load', async () => {
    answerWorkflows({ event: [] })
    await renderWithRouter(
      <WorkflowsPanel
        eventId={eventDto.id}
        eventArchived={false}
        personTypes={undefined}
        personTypesFailed={false}
      />,
      { permissions: ['events.create'] },
    )

    expect(await screen.findByText('No workflows yet')).toBeVisible()
  })

  it('is read-only without events.create', async () => {
    answerWorkflows()
    await renderPanel({ permissions: ['events.review'] })

    await stageList()
    expect(
      screen.queryByRole('button', { name: 'New workflow' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /^Delete / }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /^Move / }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByText(/only members who manage events can change them/),
    ).toBeVisible()
  })

  it('is read-only on an archived event', async () => {
    answerWorkflows()
    await renderPanel({ eventArchived: true })

    await stageList()
    expect(
      screen.queryByRole('button', { name: 'Add stage' }),
    ).not.toBeInTheDocument()
  })

  it('shows an error with a retry', async () => {
    let calls = 0
    server.use(
      http.get(`${apiUrl}/v1/staff/workflow/list`, () => {
        calls++
        return calls === 1
          ? HttpResponse.json({}, { status: 500, headers: corsHeaders })
          : HttpResponse.json({ data: [workflowDto] }, { headers: corsHeaders })
      }),
    )
    answerOccupancy()
    await renderPanel()

    expect(
      await screen.findByText('The workflows could not be loaded'),
    ).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await stageList()).toBeVisible()
  })

  it('disables the delete of a stage that holds people, and says why', async () => {
    answerWorkflows()
    answerOccupancy({ [acceptedStage.id]: 4 })
    await renderPanel()

    await stageList()
    const deleteAccepted = await screen.findByRole('button', {
      name: 'Delete Accepted',
    })
    await waitFor(() =>
      expect(deleteAccepted).toHaveAttribute('aria-disabled', 'true'),
    )
    expect(deleteAccepted).toHaveAccessibleDescription(
      'Cannot be deleted: 4 people are in this stage. Move them to another stage first.',
    )
    // The intake and the only review stage of a participant workflow stay too.
    expect(
      screen.getByRole('button', { name: 'Delete Registered' }),
    ).toHaveAccessibleDescription(
      'Cannot be deleted: Every workflow needs its intake stage.',
    )
    expect(
      screen.getByRole('button', { name: 'Delete Screening' }),
    ).toHaveAccessibleDescription(
      'Cannot be deleted: A review stage is required for participant.',
    )
    // An empty stage can go.
    expect(
      screen.getByRole('button', { name: 'Delete Attended' }),
    ).not.toHaveAttribute('aria-disabled', 'true')
  })

  it('keeps a stage delete disabled while its people are counted', async () => {
    answerWorkflows()
    server.use(
      http.get(`${apiUrl}/v1/staff/person/list`, async () => {
        await delay('infinite')
      }),
    )
    await renderPanel()

    await stageList()
    expect(
      screen.getByRole('button', { name: 'Delete Attended' }),
    ).toHaveAttribute('aria-disabled', 'true')
  })

  it('gives editors a drag handle per stage with keyboard instructions', async () => {
    answerWorkflows()
    answerOccupancy()
    await renderPanel()

    const stages = await stageList()
    const handle = within(stages).getByRole('button', {
      name: 'Move Screening',
    })
    // The keyboard path (Space, arrows, Space) is read with the handle.
    expect(handle).toHaveAccessibleDescription(
      /focus it and press Space, the arrow keys, then Space again/,
    )
    expect(
      within(stages).getAllByRole('button', { name: /^Move / }),
    ).toHaveLength(4)
  })

  it('shows an invariant the API refuses inline', async () => {
    answerWorkflows()
    answerOccupancy()
    server.use(
      http.put(`${apiUrl}/v1/staff/workflow/stage/update/:id`, () =>
        HttpResponse.json(
          { statusCode: 51304 },
          { status: 409, headers: corsHeaders },
        ),
      ),
    )
    await renderPanel()

    await stageList()
    await userEvent.click(screen.getByRole('button', { name: 'Edit Accepted' }))
    const name = screen.getByRole('textbox', { name: 'Stage name' })
    await userEvent.clear(name)
    await userEvent.type(name, 'Selected')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(
      await screen.findByText(
        'A review stage is required for staff and participants: keep at least one.',
      ),
    ).toBeVisible()
  })

  it('creates a workflow from the default of its type', async () => {
    answerWorkflows()
    answerOccupancy()
    let body: unknown
    server.use(
      http.post(`${apiUrl}/v1/staff/workflow/create`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(
          {
            data: {
              ...defaultWorkflowDto,
              id: 'e5000000-0000-4000-8000-000000000001',
              eventId: eventDto.id,
              name: 'guest',
              isDefault: false,
            },
          },
          { status: 201, headers: corsHeaders },
        )
      }),
    )
    await renderPanel()

    await stageList()
    await userEvent.click(
      screen.getByRole('button', { name: 'Create for guest' }),
    )
    const dialog = await screen.findByRole('dialog')
    expect(
      await within(dialog).findByText(
        /A copy of the default workflow of this type/,
      ),
    ).toBeVisible()
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Create workflow' }),
    )

    expect(await screen.findByText('“guest” is created.')).toBeVisible()
    expect(body).toEqual({
      eventId: eventDto.id,
      name: 'guest',
      personTypeId: guestType.id,
      fromWorkflowId: defaultWorkflowDto.id,
    })
  })
  it('folds a workflow away and opens it again, keeping its name and stage count', async () => {
    answerWorkflows()
    answerOccupancy()
    await renderPanel()

    await stageList()
    expect(screen.getByText('For participant · 4 stages')).toBeVisible()
    const toggle = screen.getByRole('button', {
      name: 'Hide the stages of Participants',
    })
    expect(toggle).toHaveAttribute('aria-expanded', 'true')

    await userEvent.click(toggle)
    await waitFor(() =>
      expect(
        screen.queryByRole('list', { name: 'Stages of Participants' }),
      ).not.toBeInTheDocument(),
    )
    expect(
      screen.getByRole('heading', { level: 3, name: 'Participants' }),
    ).toBeVisible()
    expect(screen.getByText('For participant · 4 stages')).toBeVisible()

    await userEvent.click(
      screen.getByRole('button', { name: 'Show the stages of Participants' }),
    )
    expect(await stageList()).toBeVisible()
  })

  it('collapses and expands every workflow at once', async () => {
    const guests = {
      ...defaultWorkflowDto,
      id: 'e5000000-0000-4000-8000-000000000002',
      eventId: eventDto.id,
      name: 'Guests',
      isDefault: false,
    }
    answerWorkflows({ event: [workflowDto, guests] })
    answerOccupancy()
    await renderPanel()

    await stageList()
    await screen.findByRole('list', { name: 'Stages of Guests' })
    await userEvent.click(screen.getByRole('button', { name: 'Collapse all' }))

    await waitFor(() =>
      expect(
        screen.queryAllByRole('list', { name: /^Stages of / }),
      ).toHaveLength(0),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Expand all' }))
    expect(await stageList()).toBeVisible()
    expect(
      await screen.findByRole('list', { name: 'Stages of Guests' }),
    ).toBeVisible()
  })

  it('offers no collapse-all for a single workflow', async () => {
    answerWorkflows()
    answerOccupancy()
    await renderPanel()

    await stageList()
    expect(
      screen.queryByRole('button', { name: 'Collapse all' }),
    ).not.toBeInTheDocument()
  })
})
