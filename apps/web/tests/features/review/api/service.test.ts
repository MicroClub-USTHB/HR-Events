// @vitest-environment node
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { reviewService } from '@/features/review/api/service'
import { ApiError } from '@/shared/types'
import { apiUrl } from '../../../mocks/handlers'
import {
  mockDecideResponseDto,
  mockPersonDto1,
  mockReviewDecisionDto,
  mockSubmissionDetailDto,
} from '../../../mocks/review'
import { server } from '../../../mocks/server'

describe('reviewService', () => {
  const eventId = '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11'

  it('fetches candidate queue from /v1/staff/person/list with params', async () => {
    let url: URL | undefined
    server.use(
      http.get(`${apiUrl}/v1/staff/person/list`, ({ request }) => {
        url = new URL(request.url)
        return HttpResponse.json({
          data: [mockPersonDto1],
          total: 1,
          page: 1,
          pageSize: 20,
        })
      }),
    )

    const result = await reviewService.queue(eventId, {
      page: 1,
      pageSize: 20,
      search: 'samira',
      workflowId: 'wf-1',
      stageId: 'st-1',
    })

    expect(result).toEqual({
      data: [mockPersonDto1],
      total: 1,
      page: 1,
      pageSize: 20,
    })
    expect(Object.fromEntries(url?.searchParams ?? [])).toEqual({
      eventId,
      page: '1',
      pageSize: '20',
      search: 'samira',
      workflowId: 'wf-1',
      stageId: 'st-1',
    })
  })

  it('fetches decision history from /v1/staff/review/list with params', async () => {
    let url: URL | undefined
    server.use(
      http.get(`${apiUrl}/v1/staff/review/list`, ({ request }) => {
        url = new URL(request.url)
        return HttpResponse.json({
          data: [mockReviewDecisionDto],
          total: 1,
          page: 2,
          pageSize: 10,
        })
      }),
    )

    const result = await reviewService.history(eventId, {
      page: 2,
      pageSize: 10,
      eventPersonId: mockPersonDto1.eventPersonId,
    })

    expect(result).toEqual({
      data: [mockReviewDecisionDto],
      total: 1,
      page: 2,
      pageSize: 10,
    })
    expect(Object.fromEntries(url?.searchParams ?? [])).toEqual({
      eventId,
      page: '2',
      pageSize: '10',
      eventPersonId: mockPersonDto1.eventPersonId,
    })
  })

  it('posts a single decision to /v1/staff/review/decide', async () => {
    let body: unknown
    server.use(
      http.post(`${apiUrl}/v1/staff/review/decide`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ data: mockDecideResponseDto })
      }),
    )

    const input = {
      eventPersonId: mockPersonDto1.eventPersonId,
      outcome: 'accepted' as const,
      reason: 'Looks good',
      targetStageId: 'st-accepted',
    }

    const result = await reviewService.decide(input)

    expect(body).toEqual(input)
    expect(result).toEqual(mockDecideResponseDto)
  })

  it('posts bulk decisions to /v1/staff/review/decide-bulk', async () => {
    let body: unknown
    const bulkResult = {
      results: [{ ok: true, decision: mockDecideResponseDto }],
    }
    server.use(
      http.post(
        `${apiUrl}/v1/staff/review/decide-bulk`,
        async ({ request }) => {
          body = await request.json()
          return HttpResponse.json({ data: bulkResult })
        },
      ),
    )

    const input = {
      items: [
        {
          eventPersonId: mockPersonDto1.eventPersonId,
          outcome: 'accepted' as const,
        },
      ],
    }

    const result = await reviewService.decideBulk(input)

    expect(body).toEqual(input)
    expect(result).toEqual(bulkResult)
  })

  it('posts a direct addition to /v1/staff/review/add-directly', async () => {
    let body: unknown
    server.use(
      http.post(
        `${apiUrl}/v1/staff/review/add-directly`,
        async ({ request }) => {
          body = await request.json()
          return HttpResponse.json({ data: mockDecideResponseDto })
        },
      ),
    )

    const input = {
      eventId,
      workflowId: 'wf-1',
      name: 'Direct Candidate',
      email: 'direct@example.com',
      discordId: '123456789012345678',
    }

    const result = await reviewService.addDirectly(input)

    expect(body).toEqual(input)
    expect(result).toEqual(mockDecideResponseDto)
  })

  it('fetches submission details from /v1/staff/submission/get/:id', async () => {
    server.use(
      http.get(
        `${apiUrl}/v1/staff/submission/get/${mockSubmissionDetailDto.id}`,
        () => HttpResponse.json({ data: mockSubmissionDetailDto }),
      ),
    )

    const result = await reviewService.submission(mockSubmissionDetailDto.id)
    expect(result).toEqual(mockSubmissionDetailDto)
  })

  it('rejects with an ApiError on failure', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/submission/get/missing`, () =>
        HttpResponse.json(
          { statusCode: 51500, message: 'Submission not found' },
          { status: 404 },
        ),
      ),
    )

    await expect(reviewService.submission('missing')).rejects.toMatchObject({
      constructor: ApiError,
      status: 404,
      body: { statusCode: 51500 },
    })
  })
})
