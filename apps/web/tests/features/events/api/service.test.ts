// @vitest-environment node
import { http, HttpResponse, type JsonBodyType } from 'msw'
import { describe, expect, it } from 'vitest'
import {
  eventPhasesService,
  eventsService,
} from '@/features/events/api/service'
import { ApiError } from '@/shared/types'
import {
  apiUrl,
  eventDto,
  phaseDto,
  secondPhaseDto,
} from '../../../mocks/handlers'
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
        phaseId: phaseDto.id,
      }),
    ).resolves.toEqual(page)

    const params = seen.request?.url.searchParams
    expect(params?.get('page')).toBe('2')
    expect(params?.get('pageSize')).toBe('10')
    expect(params?.get('includeArchived')).toBe('true')
    expect(params?.get('search')).toBe('hack')
    expect(params?.get('phaseId')).toBe(phaseDto.id)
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
    expect(params?.has('phaseId')).toBe(false)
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
      phaseId: phaseDto.id,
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
      data: { ...eventDto, phaseId: secondPhaseDto.id },
    })

    await expect(
      eventsService.update(eventDto.id, { phaseId: secondPhaseDto.id }),
    ).resolves.toMatchObject({ phaseId: secondPhaseDto.id })
    expect(seen.request?.method).toBe('PUT')
    expect(seen.request?.body).toEqual({ phaseId: secondPhaseDto.id })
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

describe('eventPhasesService', () => {
  it('lists the phases in order without the response envelope', async () => {
    await expect(eventPhasesService.list()).resolves.toEqual([
      phaseDto,
      secondPhaseDto,
    ])
  })

  it('creates a phase with a POST of its name', async () => {
    const seen = record('post', '/v1/staff/event-phase/create', {
      data: { id: secondPhaseDto.id, name: 'Running', position: 3 },
    })

    await expect(
      eventPhasesService.create({ name: 'Running' }),
    ).resolves.toMatchObject({ name: 'Running' })
    expect(seen.request?.body).toEqual({ name: 'Running' })
  })

  it('renames a phase with a PUT to its id', async () => {
    const seen = record('put', `/v1/staff/event-phase/update/${phaseDto.id}`, {
      data: { ...phaseDto, name: 'Preparation' },
    })

    await expect(
      eventPhasesService.rename(phaseDto.id, { name: 'Preparation' }),
    ).resolves.toMatchObject({ name: 'Preparation' })
    expect(seen.request?.method).toBe('PUT')
    expect(seen.request?.body).toEqual({ name: 'Preparation' })
  })

  it('reorders with every phase id in the new order and returns the renumbered list', async () => {
    const order = [secondPhaseDto.id, phaseDto.id]

    await expect(
      eventPhasesService.reorder({ phases: order }),
    ).resolves.toEqual([
      { ...secondPhaseDto, position: 1 },
      { ...phaseDto, position: 2 },
    ])
  })

  it('deletes a phase with a DELETE to its id', async () => {
    const seen = record(
      'delete',
      `/v1/staff/event-phase/delete/${phaseDto.id}`,
      {
        data: phaseDto,
      },
    )

    await expect(eventPhasesService.delete(phaseDto.id)).resolves.toEqual(
      phaseDto,
    )
    expect(seen.request?.method).toBe('DELETE')
  })

  it('rejects with the "phase in use" code when an event still uses it', async () => {
    server.use(
      http.delete(`${apiUrl}/v1/staff/event-phase/delete/:id`, () =>
        HttpResponse.json(
          { statusCode: 51005, message: 'The phase is used by an event' },
          { status: 409 },
        ),
      ),
    )

    const error: unknown = await eventPhasesService
      .delete(phaseDto.id)
      .catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 409, body: { statusCode: 51005 } })
  })
})
