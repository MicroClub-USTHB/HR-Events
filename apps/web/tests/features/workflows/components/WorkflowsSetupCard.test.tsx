import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { WorkflowsSetupCard } from '@/features/workflows'
import { apiUrl, corsHeaders, eventDto } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'
import { answerWorkflows, workflowDto } from '../fixtures'

async function renderCard() {
  const onConfirm = vi.fn()
  const onEdit = vi.fn()
  await renderWithRouter(
    <WorkflowsSetupCard
      eventId={eventDto.id}
      onConfirm={onConfirm}
      onEdit={onEdit}
    />,
  )
  return { onConfirm, onEdit }
}

describe('WorkflowsSetupCard', () => {
  it('shows the workflows the event started with, stage by stage', async () => {
    answerWorkflows()
    await renderCard()

    expect(
      await screen.findByRole('heading', {
        name: 'Your event starts with these workflows',
      }),
    ).toBeVisible()
    const stages = await screen.findByRole('list', {
      name: `Stages of ${workflowDto.name}`,
    })
    expect(within(stages).getAllByRole('listitem').length).toBe(
      workflowDto.stages.length,
    )
  })

  it('asks whether they need a change and lets HR accept them', async () => {
    answerWorkflows()
    const { onConfirm, onEdit } = await renderCard()
    await screen.findByText(workflowDto.name)

    expect(screen.getByText(/Does this need any change\?/)).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Looks good' }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onEdit).not.toHaveBeenCalled()
  })

  it('lets HR open the workflows to change them', async () => {
    answerWorkflows()
    const { onEdit } = await renderCard()
    await screen.findByText(workflowDto.name)

    await userEvent.click(
      screen.getByRole('button', { name: 'Change the workflows' }),
    )
    expect(onEdit).toHaveBeenCalledTimes(1)
  })

  it('says so when nothing was copied', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/workflow/list`, () =>
        HttpResponse.json({ data: [] }, { headers: corsHeaders }),
      ),
    )
    await renderCard()

    expect(await screen.findByText(/No workflow was copied yet/)).toBeVisible()
  })

  it('keeps the buttons usable when the workflows cannot be loaded', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/workflow/list`, () =>
        HttpResponse.json(
          { statusCode: 500, message: 'Down' },
          { status: 500, headers: corsHeaders },
        ),
      ),
    )
    await renderCard()

    expect(
      await screen.findByText(/The workflows could not be loaded/),
    ).toBeVisible()
    expect(screen.getByRole('button', { name: 'Looks good' })).toBeEnabled()
  })
})
