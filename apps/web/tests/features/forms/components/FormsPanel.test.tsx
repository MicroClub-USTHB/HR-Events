import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import type {
  CreateFormDto,
  EventPermission,
  FormDto,
} from '@hr-event/contracts'
import { describe, expect, it } from 'vitest'
import { FormsPanel } from '@/features/forms'
import { draftFormDto } from '../../../mocks/forms'
import { apiUrl, corsHeaders, eventDto } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const workflows = [
  { id: '4d9f0a1b-0000-4000-8000-000000000001', name: 'Participants' },
]

const { fields: _fields, ...draftForm } = draftFormDto

function answerForms(forms: FormDto[]) {
  server.use(
    http.get(`${apiUrl}/v1/staff/form/list`, () =>
      HttpResponse.json(
        { data: forms, total: forms.length, page: 1, pageSize: 100 },
        { headers: corsHeaders },
      ),
    ),
  )
}

async function renderPanel(permissions: EventPermission[] = ['events.create']) {
  await renderWithRouter(
    <FormsPanel
      eventId={eventDto.id}
      eventArchived={false}
      workflows={workflows}
    />,
    { permissions },
  )
}

describe('FormsPanel', () => {
  it('lists the forms with their status and leaves archived ones out', async () => {
    answerForms([
      { ...draftForm, status: 'open', webhookLinked: true },
      {
        ...draftForm,
        id: '5e0a1b2c-0000-4000-8000-000000000009',
        name: 'Old form',
        archivedAt: '2026-11-02T10:00:00.000Z',
      },
    ])
    await renderPanel()

    const link = await screen.findByRole('link', {
      name: 'Hackathon registration',
    })
    const row = link.closest('li') as HTMLElement
    expect(within(row).getByText('Open')).toBeVisible()
    expect(within(row).getByText(/webhook linked/)).toBeVisible()
    expect(screen.queryByText('Old form')).not.toBeInTheDocument()
  })

  it('shows the empty state, and no create button without events.create', async () => {
    answerForms([])
    await renderPanel(['events.review'])

    expect(await screen.findByText('No forms yet')).toBeVisible()
    expect(
      screen.queryByRole('button', { name: 'New form' }),
    ).not.toBeInTheDocument()
  })

  it('shows an error with a retry', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/form/list`, () =>
        HttpResponse.json(
          { statusCode: 50000, message: 'boom' },
          { status: 500, headers: corsHeaders },
        ),
      ),
    )
    await renderPanel()

    expect(
      await screen.findByText('The forms could not be loaded'),
    ).toBeVisible()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeVisible()
  })

  it('requires a workflow for a registration form and builds the link from the name', async () => {
    answerForms([])
    let sent: CreateFormDto | undefined
    server.use(
      http.post(`${apiUrl}/v1/staff/form/create`, async ({ request }) => {
        sent = (await request.json()) as CreateFormDto
        return HttpResponse.json(
          { data: { ...draftFormDto, name: sent.name, slug: sent.slug } },
          { status: 201, headers: corsHeaders },
        )
      }),
    )
    const user = userEvent.setup()
    await renderPanel()

    await user.click(await screen.findByRole('button', { name: 'New form' }))
    await user.type(screen.getByLabelText(/^Name/), 'Hackathon 2026!')
    expect(screen.getByLabelText(/^Public link/)).toHaveValue('hackathon-2026')

    await user.click(screen.getByRole('button', { name: 'Create form' }))
    expect(
      await screen.findByText('A registration form needs a workflow.'),
    ).toBeVisible()
    expect(sent).toBeUndefined()
  })

  it('creates a form that needs no workflow', async () => {
    answerForms([])
    let sent: CreateFormDto | undefined
    server.use(
      http.post(`${apiUrl}/v1/staff/form/create`, async ({ request }) => {
        sent = (await request.json()) as CreateFormDto
        return HttpResponse.json(
          {
            data: {
              ...draftFormDto,
              purpose: 'other',
              workflowId: null,
              name: sent.name,
              slug: sent.slug,
            },
          },
          { status: 201, headers: corsHeaders },
        )
      }),
    )
    const user = userEvent.setup()
    await renderPanel()

    await user.click(await screen.findByRole('button', { name: 'New form' }))
    await user.click(screen.getByRole('combobox', { name: 'Purpose' }))
    await user.click(await screen.findByRole('option', { name: /^Other/ }))
    await user.type(screen.getByLabelText(/^Name/), 'Feedback')
    await user.click(screen.getByRole('button', { name: 'Create form' }))

    expect(
      await screen.findByText('“Feedback” is created. Add its fields next.'),
    ).toBeVisible()
    expect(sent).toEqual({
      eventId: eventDto.id,
      purpose: 'other',
      name: 'Feedback',
      slug: 'feedback',
      description: null,
      workflowId: null,
    })
  })
})
