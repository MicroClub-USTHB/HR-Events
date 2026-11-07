// @vitest-environment node
import { http, HttpResponse } from 'msw'
import type { PersonTypeDto } from '@hr-event/contracts'
import { describe, expect, it } from 'vitest'
import { personTypesService } from '@/features/person-types/api/service'
import { ApiError } from '@/shared/types'
import { apiUrl, juryTypeDto, personTypeDtos } from '../../../mocks/handlers'
import { server } from '../../../mocks/server'

describe('personTypesService', () => {
  it('lists every type, archived ones included', async () => {
    let url: URL | undefined
    server.use(
      http.get(`${apiUrl}/v1/staff/person-type/list`, ({ request }) => {
        url = new URL(request.url)
        return HttpResponse.json({
          data: personTypeDtos,
          total: personTypeDtos.length,
          page: 1,
          pageSize: 100,
        })
      }),
    )

    await expect(personTypesService.list()).resolves.toEqual(personTypeDtos)
    expect(Object.fromEntries(url?.searchParams ?? [])).toEqual({
      page: '1',
      pageSize: '100',
    })
  })

  it('reads every page when the list is longer than one', async () => {
    const pages: string[] = []
    const many = (count: number, prefix: string): PersonTypeDto[] =>
      Array.from({ length: count }, (_, index) => ({
        ...juryTypeDto,
        id: `${prefix}-${index}`,
      }))
    server.use(
      http.get(`${apiUrl}/v1/staff/person-type/list`, ({ request }) => {
        const page = new URL(request.url).searchParams.get('page') ?? ''
        pages.push(page)
        return HttpResponse.json({
          data: page === '1' ? many(100, 'a') : many(5, 'b'),
          total: 105,
          page: Number(page),
          pageSize: 100,
        })
      }),
    )

    await expect(personTypesService.list()).resolves.toHaveLength(105)
    expect(pages).toEqual(['1', '2'])
  })

  it('creates a type and unwraps it', async () => {
    let body: unknown
    server.use(
      http.post(
        `${apiUrl}/v1/staff/person-type/create`,
        async ({ request }) => {
          body = await request.json()
          return HttpResponse.json(
            { data: { ...juryTypeDto, name: 'Speaker' } },
            { status: 201 },
          )
        },
      ),
    )

    await expect(
      personTypesService.create({ name: 'Speaker' }),
    ).resolves.toMatchObject({ name: 'Speaker' })
    expect(body).toEqual({ name: 'Speaker' })
  })

  it('renames a type by id', async () => {
    let body: unknown
    server.use(
      http.put(
        `${apiUrl}/v1/staff/person-type/update/${juryTypeDto.id}`,
        async ({ request }) => {
          body = await request.json()
          return HttpResponse.json({ data: { ...juryTypeDto, name: 'Judge' } })
        },
      ),
    )

    await expect(
      personTypesService.rename(juryTypeDto.id, { name: 'Judge' }),
    ).resolves.toMatchObject({ name: 'Judge' })
    expect(body).toEqual({ name: 'Judge' })
  })

  it('archives a type by id', async () => {
    await expect(
      personTypesService.archive(juryTypeDto.id),
    ).resolves.toMatchObject({
      id: juryTypeDto.id,
      archivedAt: '2026-11-05T12:00:00.000Z',
    })
  })

  it('turns a refusal into an ApiError with the body', async () => {
    server.use(
      http.post(`${apiUrl}/v1/staff/person-type/create`, () =>
        HttpResponse.json({ statusCode: 51201 }, { status: 409 }),
      ),
    )

    const error: unknown = await personTypesService
      .create({ name: 'jury' })
      .catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 409, body: { statusCode: 51201 } })
  })
})
