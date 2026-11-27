// @vitest-environment node
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { workflowsService } from '@/features/workflows/api/service'
import { ApiError } from '@/shared/types'
import { apiUrl, eventDto } from '../../../mocks/handlers'
import { server } from '../../../mocks/server'
import {
  defaultWorkflowDto,
  intakeStage,
  reviewStage,
  transitionDtos,
  workflowDto,
} from '../fixtures'

describe('workflowsService', () => {
  it('lists the workflows of one event', async () => {
    let url: URL | undefined
    server.use(
      http.get(`${apiUrl}/v1/staff/workflow/list`, ({ request }) => {
        url = new URL(request.url)
        return HttpResponse.json({ data: [workflowDto] })
      }),
    )

    await expect(workflowsService.list(eventDto.id)).resolves.toEqual([
      workflowDto,
    ])
    expect(Object.fromEntries(url?.searchParams ?? [])).toEqual({
      eventId: eventDto.id,
    })
  })

  it('copies the defaults into an event with a POST of the event id', async () => {
    let body: unknown
    server.use(
      http.post(
        `${apiUrl}/v1/staff/workflow/seed-defaults`,
        async ({ request }) => {
          body = await request.json()
          return HttpResponse.json({ data: [workflowDto] }, { status: 201 })
        },
      ),
    )

    await expect(
      workflowsService.seedDefaults({ eventId: eventDto.id }),
    ).resolves.toEqual([workflowDto])
    expect(body).toEqual({ eventId: eventDto.id })
  })

  it('lists the defaults without an event filter', async () => {
    let url: URL | undefined
    server.use(
      http.get(`${apiUrl}/v1/staff/workflow/list`, ({ request }) => {
        url = new URL(request.url)
        return HttpResponse.json({ data: [defaultWorkflowDto] })
      }),
    )

    await expect(workflowsService.list(null)).resolves.toEqual([
      defaultWorkflowDto,
    ])
    expect(url?.search).toBe('')
  })

  it('creates a workflow from a default', async () => {
    let body: unknown
    server.use(
      http.post(`${apiUrl}/v1/staff/workflow/create`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ data: workflowDto }, { status: 201 })
      }),
    )
    const input = {
      eventId: eventDto.id,
      name: 'Participants',
      personTypeId: workflowDto.personTypeId,
      fromWorkflowId: defaultWorkflowDto.id,
    }

    await expect(workflowsService.create(input)).resolves.toEqual(workflowDto)
    expect(body).toEqual(input)
  })

  it('reorders the stages of a workflow', async () => {
    let body: unknown
    server.use(
      http.put(
        `${apiUrl}/v1/staff/workflow/stage/reorder/${workflowDto.id}`,
        async ({ request }) => {
          body = await request.json()
          return HttpResponse.json({ data: [reviewStage, intakeStage] })
        },
      ),
    )

    await expect(
      workflowsService.reorderStages(workflowDto.id, {
        stageIds: [reviewStage.id, intakeStage.id],
      }),
    ).resolves.toEqual([reviewStage, intakeStage])
    expect(body).toEqual({ stageIds: [reviewStage.id, intakeStage.id] })
  })

  it('counts the people of a stage with a one-row page', async () => {
    let url: URL | undefined
    server.use(
      http.get(`${apiUrl}/v1/staff/person/list`, ({ request }) => {
        url = new URL(request.url)
        return HttpResponse.json({ data: [], total: 7, page: 1, pageSize: 1 })
      }),
    )

    await expect(
      workflowsService.countStagePeople(eventDto.id, reviewStage.id),
    ).resolves.toBe(7)
    expect(Object.fromEntries(url?.searchParams ?? [])).toEqual({
      eventId: eventDto.id,
      stageId: reviewStage.id,
      page: '1',
      pageSize: '1',
    })
  })

  it('reads the stage history of an event person', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/workflow/history/:id`, () =>
        HttpResponse.json({ data: transitionDtos }),
      ),
    )

    await expect(
      workflowsService.history('c1000000-0000-4000-8000-000000000001'),
    ).resolves.toEqual(transitionDtos)
  })

  it('rejects a refused stage delete with the API error body', async () => {
    server.use(
      http.delete(`${apiUrl}/v1/staff/workflow/stage/delete/:id`, () =>
        HttpResponse.json({ statusCode: 51305 }, { status: 409 }),
      ),
    )

    const failure = await workflowsService
      .removeStage(reviewStage.id)
      .catch((error: unknown) => error)
    expect(failure).toBeInstanceOf(ApiError)
    expect(failure).toMatchObject({ status: 409, body: { statusCode: 51305 } })
  })
})
