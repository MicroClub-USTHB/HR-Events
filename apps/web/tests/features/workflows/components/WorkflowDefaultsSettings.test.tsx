import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import type { EventPermission } from '@hr-event/contracts'
import { describe, expect, it } from 'vitest'
import { WorkflowDefaultsSettings } from '@/features/workflows'
import { apiUrl, corsHeaders } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'
import {
  answerWorkflows,
  defaultWorkflowDto,
  juryType,
  personTypes,
} from '../fixtures'

async function renderSettings(
  permissions: EventPermission[] = ['events.create'],
) {
  await renderWithRouter(
    <WorkflowDefaultsSettings
      personTypes={personTypes}
      personTypesFailed={false}
    />,
    { permissions },
  )
  await userEvent.click(
    await screen.findByRole('button', { name: /Default workflows/ }),
  )
}

describe('WorkflowDefaultsSettings', () => {
  it('lists the defaults and the types that have none', async () => {
    answerWorkflows()
    await renderSettings()

    expect(
      await screen.findByRole('list', { name: 'Stages of Guests (default)' }),
    ).toBeVisible()
    expect(screen.getByText('For guest')).toBeVisible()
    const missing = screen.getByRole('list', {
      name: 'Person types without a workflow',
    })
    expect(
      within(missing).getAllByText(/No default workflow for this type yet/),
    ).toHaveLength(2)
  })

  it('creates a default for a type without one, offering only those types', async () => {
    answerWorkflows()
    let body: unknown
    server.use(
      http.post(`${apiUrl}/v1/staff/workflow/create`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(
          {
            data: {
              ...defaultWorkflowDto,
              id: 'd1000000-0000-4000-8000-000000000009',
              name: 'Jury flow',
              personTypeId: juryType.id,
            },
          },
          { status: 201, headers: corsHeaders },
        )
      }),
    )
    await renderSettings()

    await userEvent.click(
      await screen.findByRole('button', { name: 'Create for jury' }),
    )
    const dialog = await screen.findByRole('dialog')
    // A default never starts from another one.
    expect(within(dialog).queryByText('Start from')).not.toBeInTheDocument()
    const name = within(dialog).getByRole('textbox', { name: 'Name' })
    expect(name).toHaveValue('jury')
    await userEvent.clear(name)
    await userEvent.type(name, 'Jury flow')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Create workflow' }),
    )

    expect(await screen.findByText('“Jury flow” is created.')).toBeVisible()
    expect(body).toEqual({
      eventId: null,
      name: 'Jury flow',
      personTypeId: juryType.id,
    })
  })

  it('shows a taken name under the name field', async () => {
    answerWorkflows({ defaults: [] })
    server.use(
      http.post(`${apiUrl}/v1/staff/workflow/create`, () =>
        HttpResponse.json(
          { statusCode: 51309 },
          { status: 409, headers: corsHeaders },
        ),
      ),
    )
    await renderSettings()

    expect(await screen.findByText('No default workflows yet')).toBeVisible()
    await userEvent.click(
      screen.getByRole('button', { name: 'New default workflow' }),
    )
    const dialog = await screen.findByRole('dialog')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Create workflow' }),
    )

    expect(
      await within(dialog).findAllByText(
        'A workflow with this name already exists here.',
      ),
    ).not.toHaveLength(0)
  })

  it('is read-only without events.create', async () => {
    answerWorkflows()
    await renderSettings(['events.review'])

    await screen.findByRole('list', { name: 'Stages of Guests (default)' })
    expect(
      screen.queryByRole('button', { name: /Create for/ }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Add stage' }),
    ).not.toBeInTheDocument()
  })
})
