// @vitest-environment node
import { http, HttpResponse, type JsonBodyType } from 'msw'
import { describe, expect, it } from 'vitest'
import { eventsService } from '@/features/events/api/service'
import { ApiError } from '@/shared/types'
import { apiUrl, eventDto } from '../../../mocks/handlers'
import { server } from '../../../mocks/server'

interface Recorded {
  method: string
  url: URL
  body: unknown
}

// Answers like the default handler would, and keeps the request that reached the network.
function record(
  method: 'get' | 'post' | 'put' | 'delete',
  path: string,
  data: JsonBodyType,
) {
  const seen: { request?: Recorded } = {}
  server.use(
    http[method](`${apiUrl}${path}`, async ({ request }) => {
      const text = await request.text()
      seen.request = {
        method: request.method,
        url: new URL(request.url),
        body: text ? (JSON.parse(text) as unknown) : undefined,
      }
      return HttpResponse.json(data)
    }),
  )
  return seen
}

describe('eventsService', () => {
  it('lists events with the filters as query params and keeps the paging totals', async () => {
    const page = { data: [eventDto], total: 1, page: 2, pageSize: 10 }
    const seen = record('get', '/v1/staff/event/list', page)

    await expect(
      eventsService.list({
        page: 2,
        pageSize: 10,
        includeArchived: true,
        search: 'hack',
      }),
    ).resolves.toEqual(page)

    const params = seen.request?.url.searchParams
    expect(params?.get('page')).toBe('2')
    expect(params?.get('pageSize')).toBe('10')
    expect(params?.get('includeArchived')).toBe('true')
    expect(params?.get('search')).toBe('hack')
  })

  it('leaves unset filters out of the query', async () => {
    const seen = record('get', '/v1/staff/event/list', {
      data: [],
      total: 0,
      page: 1,
      pageSize: 20,
    })

    await eventsService.list({ page: 1, pageSize: 20, includeArchived: false })

    const params = seen.request?.url.searchParams
    expect(params?.has('search')).toBe(false)
  })

  it('gets one event without the response envelope', async () => {
    await expect(eventsService.get(eventDto.id)).resolves.toEqual(eventDto)
  })

  it('creates an event with a POST of the input', async () => {
    const input = {
      name: 'Hackathon 2026',
      description: '24h hackathon',
      location: 'USTHB',
      startsAt: '2026-12-05T09:00:00.000Z',
      endsAt: '2026-12-06T09:00:00.000Z',
    }
    const seen = record('post', '/v1/staff/event/create', {
      data: { ...eventDto, ...input },
    })

    await expect(eventsService.create(input)).resolves.toMatchObject(input)
    expect(seen.request?.method).toBe('POST')
    expect(seen.request?.body).toEqual(input)
  })

  it('updates an event with a PUT of the changed fields only', async () => {
    const seen = record('put', `/v1/staff/event/update/${eventDto.id}`, {
      data: { ...eventDto, location: 'Amphi A' },
    })

    await expect(
      eventsService.update(eventDto.id, { location: 'Amphi A' }),
    ).resolves.toMatchObject({ location: 'Amphi A' })
    expect(seen.request?.method).toBe('PUT')
    expect(seen.request?.body).toEqual({ location: 'Amphi A' })
  })

  it('archives an event with a POST and returns it archived', async () => {
    const event = await eventsService.archive(eventDto.id)

    expect(event.id).toBe(eventDto.id)
    expect(event.archivedAt).not.toBeNull()
  })

  it('rejects with an ApiError that keeps the API status code', async () => {
    server.use(
      http.post(`${apiUrl}/v1/staff/event/archive/:id`, () =>
        HttpResponse.json(
          {
            statusCode: 51002,
            message: 'An archived event cannot be modified',
          },
          { status: 409 },
        ),
      ),
    )

    const error: unknown = await eventsService
      .archive(eventDto.id)
      .catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 409, body: { statusCode: 51002 } })
  })
})
